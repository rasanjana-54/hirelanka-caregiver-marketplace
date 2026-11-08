import assert from 'node:assert/strict';
import { once } from 'node:events';
import express from 'express';
import test from 'node:test';
import { createMarketplaceRouter } from '../routes/marketplace.js';

const createErrorResponse = (res, status, code, message) => res.status(status).json({
  success: false,
  error: { code, message }
});

const createTestServer = async (query) => {
  const app = express();
  app.use(express.json());
  app.use('/api', createMarketplaceRouter({
    query,
    pool: {},
    createErrorResponse,
    requireAuth: (req, res, next) => {
      const role = req.get('authorization')?.replace('Bearer ', '');
      if (!role) return createErrorResponse(res, 401, 'UNAUTHORIZED', 'A valid bearer token is required');
      req.user = { id: 'test-user', userType: role };
      return next();
    }
  }));
  const server = app.listen(0);
  await once(server, 'listening');
  return {
    server,
    baseUrl: `http://127.0.0.1:${server.address().port}/api`,
    close: async () => {
      server.closeAllConnections();
      await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
    }
  };
};

test('admin dashboard requires authentication and admin role', async t => {
  const app = await createTestServer(async () => ({ rows: [] }));
  t.after(app.close);

  const anonymous = await fetch(`${app.baseUrl}/admin/dashboard`);
  assert.equal(anonymous.status, 401);

  const family = await fetch(`${app.baseUrl}/admin/dashboard`, {
    headers: { Authorization: 'Bearer family' }
  });
  assert.equal(family.status, 403);
});

test('admin dashboard returns summary, listings, payments, and reviews', async t => {
  const summary = { totalUsers: 4, totalCaregivers: 2, pendingCaregivers: 1, pendingReviews: 1, pendingAgencies: 1, pendingPayments: 0, revenue: '0.00' };
  const caregiver = { id: 'caregiver-1', fullName: 'Test Caregiver', isVerified: false };
  const agency = { id: 'agency-1', agencyName: 'Test Agency', isVerified: false };
  const review = { id: 'review-1', reviewerName: 'Test Family', isVerified: false };
  const app = await createTestServer(async sql => {
    if (sql.includes('"totalUsers"')) return { rows: [summary] };
    if (sql.includes('FROM caregiver_profiles c')) return { rows: [caregiver] };
    if (sql.includes('FROM agency_profiles a')) return { rows: [agency] };
    if (sql.includes('FROM payment_records ORDER BY')) return { rows: [] };
    if (sql.includes('FROM reviews r')) return { rows: [review] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  t.after(app.close);

  const response = await fetch(`${app.baseUrl}/admin/dashboard`, {
    headers: { Authorization: 'Bearer admin' }
  });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), {
    success: true,
    summary,
    caregivers: [caregiver],
    agencies: [agency],
    payments: [],
    reviews: [review]
  });
});

test('review moderation validates status and persists the admin decision', async t => {
  const updates = [];
  const app = await createTestServer(async (sql, values) => {
    if (sql.startsWith('UPDATE reviews')) {
      updates.push(values);
      return { rows: [{ id: values[0], isVerified: values[1] }] };
    }
    if (sql.includes('INSERT INTO admin_audit_logs')) return { rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  t.after(app.close);

  const invalid = await fetch(`${app.baseUrl}/admin/reviews/review-1/verification`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_verified: 'false' })
  });
  assert.equal(invalid.status, 400);
  assert.equal(updates.length, 0);

  const response = await fetch(`${app.baseUrl}/admin/reviews/review-1/verification`, {
    method: 'PATCH',
    headers: { Authorization: 'Bearer admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_verified: false })
  });
  assert.equal(response.status, 200);
  assert.deepEqual(updates, [['review-1', false]]);
});

test('agency approval validates the decision and records an audit event', async t => {
  const calls = [];
  const app = await createTestServer(async (sql, values) => {
    calls.push({ sql, values });
    if (sql.startsWith('UPDATE agency_profiles')) return { rows: [{ id: 'agency-1', isVerified: true }] };
    if (sql.includes('INSERT INTO admin_audit_logs')) return { rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  t.after(app.close);

  const invalid = await fetch(`${app.baseUrl}/admin/agencies/agency-1/verification`, {
    method: 'PATCH',
    headers: { Authorization: 'admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_verified: 'true' })
  });
  assert.equal(invalid.status, 400);

  const response = await fetch(`${app.baseUrl}/admin/agencies/agency-1/verification`, {
    method: 'PATCH',
    headers: { Authorization: 'admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ is_verified: true })
  });
  assert.equal(response.status, 200);
  assert.equal(calls.length, 2);
  assert.deepEqual(calls[1].values.slice(1, 4), ['agency.approved', 'agency', 'agency-1']);
});

test('caregiver rejection persists a distinct rejected status', async t => {
  const calls = [];
  const app = await createTestServer(async (sql, values) => {
    calls.push({ sql, values });
    if (sql.startsWith('UPDATE caregiver_profiles SET approval_status')) {
      return { rows: [{ id: values[0], isVerified: false, approvalStatus: values[1] }] };
    }
    if (sql.includes('INSERT INTO admin_audit_logs')) return { rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  t.after(app.close);

  const response = await fetch(`${app.baseUrl}/admin/caregivers/caregiver-1/decision`, {
    method: 'PATCH',
    headers: { Authorization: 'admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ status: 'rejected' })
  });
  assert.equal(response.status, 200);
  assert.equal((await response.json()).caregiver.approvalStatus, 'rejected');
  assert.deepEqual(calls[0].values, ['caregiver-1', 'rejected']);
  assert.deepEqual(calls[1].values.slice(1, 4), ['caregiver.rejected', 'caregiver', 'caregiver-1']);
});

test('admin can create a pending payment record with a positive amount and reference', async t => {
  const calls = [];
  const app = await createTestServer(async (sql, values) => {
    calls.push({ sql, values });
    if (sql.startsWith('INSERT INTO payment_records')) {
      return { rows: [{ id: 'payment-1', payerName: values[0], paymentType: values[2], amount: values[3], reference: values[4], status: 'pending' }] };
    }
    if (sql.includes('INSERT INTO admin_audit_logs')) return { rows: [] };
    throw new Error(`Unexpected query: ${sql}`);
  });
  t.after(app.close);

  const invalid = await fetch(`${app.baseUrl}/admin/payments`, {
    method: 'POST',
    headers: { Authorization: 'admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ payer_name: 'Test', payment_type: 'listing_fee', amount: 0, reference: 'receipt-1' })
  });
  assert.equal(invalid.status, 400);

  const response = await fetch(`${app.baseUrl}/admin/payments`, {
    method: 'POST',
    headers: { Authorization: 'admin', 'Content-Type': 'application/json' },
    body: JSON.stringify({ payer_name: 'Test Payer', payment_type: 'subscription', amount: 5000, reference: 'receipt-1' })
  });
  assert.equal(response.status, 201);
  assert.equal((await response.json()).payment.status, 'pending');
  assert.equal(calls.length, 2);
  assert.equal(calls[0].values[3], 5000);
});

test('hospital search includes Kaggle names as searchable aliases', async t => {
  const hospital = {
    id: 'hospital-kandy',
    name: 'Teaching Hospital Kandy',
    aliases: ['Kandy Teaching Hospital'],
    district: 'Kandy'
  };
  const app = await createTestServer(async (sql, values) => {
    assert.match(sql, /unnest\(CASE h\.name/);
    assert.deepEqual(values, ['%Kandy Teaching Hospital%', 'Kandy Teaching Hospital']);
    return { rows: [hospital] };
  });
  t.after(app.close);

  const response = await fetch(`${app.baseUrl}/hospitals/search?query=Kandy%20Teaching%20Hospital`);
  assert.equal(response.status, 200);
  assert.deepEqual((await response.json()).hospitals, [hospital]);
});
