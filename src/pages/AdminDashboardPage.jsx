import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity, Building2, CircleDollarSign, ClipboardList, FileText, LayoutDashboard,
  MapPin, Pencil, Plus, Search, ShieldCheck, Users, X
} from 'lucide-react';
import { apiRequest } from '../lib/api';

const tabs = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'listings', label: 'Listing management', icon: Users },
  { id: 'payments', label: 'Payments', icon: CircleDollarSign },
  { id: 'hospitals', label: 'Hospitals', icon: Building2 },
  { id: 'reports', label: 'Reports', icon: ClipboardList },
  { id: 'audit', label: 'Audit logs', icon: Activity },
  { id: 'reviews', label: 'Reviews', icon: FileText }
];

const money = value => `Rs. ${Number(value || 0).toLocaleString('en-LK', { maximumFractionDigits: 2 })}`;
const statusStyle = status => status === 'verified' || status === true
  || status === 'approved'
  ? 'bg-emerald-50 text-emerald-700 ring-emerald-200'
  : status === 'rejected'
    ? 'bg-red-50 text-red-700 ring-red-200'
    : 'bg-amber-50 text-amber-700 ring-amber-200';
const EMPTY_LIST = [];

const StatusBadge = ({ children, status }) => (
  <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${statusStyle(status)}`}>
    {children}
  </span>
);

const Metric = ({ label, value, note, icon: Icon, accent = 'text-cyan-700' }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-start justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">{value ?? '—'}</p>
      </div>
      <span className={`rounded-xl bg-cyan-50 p-2.5 ${accent}`}><Icon className="h-5 w-5" /></span>
    </div>
    {note && <p className="mt-3 text-xs text-slate-500">{note}</p>}
  </div>
);

const EmptyState = ({ children }) => (
  <div className="rounded-xl border border-dashed border-slate-300 px-5 py-12 text-center text-sm text-slate-500">{children}</div>
);

export const AdminDashboardPage = () => {
  const [dashboard, setDashboard] = useState(null);
  const [hospitals, setHospitals] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeTab, setActiveTab] = useState('overview');
  const [listingType, setListingType] = useState('caregivers');
  const [searchTerm, setSearchTerm] = useState('');
  const [dashboardError, setDashboardError] = useState('');
  const [actionError, setActionError] = useState('');
  const [savingAction, setSavingAction] = useState(false);
  const [showHospitalForm, setShowHospitalForm] = useState(false);
  const [editingHospital, setEditingHospital] = useState(null);
  const [showPaymentForm, setShowPaymentForm] = useState(false);
  const [hospitalForm, setHospitalForm] = useState({});
  const [paymentForm, setPaymentForm] = useState({ payment_type: 'listing_fee' });

  const loadDashboard = async () => {
    const data = await apiRequest('/admin/dashboard');
    setDashboard(data);
    return data;
  };

  const loadHospitals = async () => {
    const data = await apiRequest('/admin/hospitals');
    setHospitals(data.hospitals);
  };

  const loadAuditLogs = async () => {
    const data = await apiRequest('/admin/audit-logs');
    setAuditLogs(data.logs);
  };

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/admin/dashboard'), apiRequest('/admin/hospitals')])
      .then(([data, hospitalData]) => {
        if (!active) return;
        setDashboard(data);
        setHospitals(hospitalData.hospitals);
        setDashboardError('');
      })
      .catch(error => {
        if (active) setDashboardError(error instanceof Error ? error.message : 'Could not load administrator data.');
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (activeTab !== 'audit') return undefined;
    let active = true;
    apiRequest('/admin/audit-logs')
      .then(data => { if (active) setAuditLogs(data.logs); })
      .catch(error => { if (active) setActionError(error instanceof Error ? error.message : 'Could not load audit history.'); });
    return () => { active = false; };
  }, [activeTab]);

  const summary = dashboard?.summary || {};
  const caregivers = dashboard?.caregivers || EMPTY_LIST;
  const agencies = dashboard?.agencies || EMPTY_LIST;
  const payments = dashboard?.payments || EMPTY_LIST;
  const reviews = dashboard?.reviews || EMPTY_LIST;
  const visibleCaregivers = useMemo(() => caregivers.filter(person =>
    `${person.fullName || ''} ${person.email || ''}`.toLowerCase().includes(searchTerm.toLowerCase())), [caregivers, searchTerm]);
  const visibleAgencies = useMemo(() => agencies.filter(agency =>
    `${agency.agencyName || ''} ${agency.email || ''}`.toLowerCase().includes(searchTerm.toLowerCase())), [agencies, searchTerm]);
  const visiblePayments = useMemo(() => payments.filter(payment =>
    `${payment.payerName || ''} ${payment.payerEmail || ''} ${payment.reference || ''}`.toLowerCase().includes(searchTerm.toLowerCase())), [payments, searchTerm]);
  const verifiedRevenue = useMemo(() => payments.reduce((sum, payment) =>
    payment.status === 'verified' ? sum + Number(payment.amount || 0) : sum, 0), [payments]);
  const recentRevenue = useMemo(() => {
    const months = [];
    const now = new Date();
    for (let offset = 5; offset >= 0; offset -= 1) {
      const date = new Date(now.getFullYear(), now.getMonth() - offset, 1);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
      const total = payments.reduce((sum, payment) => {
        if (payment.status !== 'verified') return sum;
        const created = new Date(payment.verifiedAt || payment.createdAt);
        return `${created.getFullYear()}-${String(created.getMonth() + 1).padStart(2, '0')}` === key
          ? sum + Number(payment.amount || 0) : sum;
      }, 0);
      months.push({ key, label: date.toLocaleDateString('en', { month: 'short' }), total });
    }
    return months;
  }, [payments]);

  const performAdminAction = async (request, successMessage) => {
    setSavingAction(true);
    setActionError('');
    try {
      await request();
      await loadDashboard();
      if (activeTab === 'hospitals') await loadHospitals();
      if (activeTab === 'audit') await loadAuditLogs();
      if (successMessage) setActionError('');
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'The action could not be completed.');
    } finally {
      setSavingAction(false);
    }
  };

  const setHospitalField = (field, value) => setHospitalForm(previous => ({ ...previous, [field]: value }));
  const openHospitalForm = hospital => {
    setEditingHospital(hospital || null);
    setHospitalForm(hospital ? {
      name: hospital.name,
      location: hospital.location,
      district: hospital.district,
      hospital_type: hospital.hospitalType,
      phone: hospital.phone || '',
      latitude: hospital.latitude,
      longitude: hospital.longitude
    } : { name: '', location: '', district: '', hospital_type: 'government', phone: '', latitude: '', longitude: '' });
    setShowHospitalForm(true);
  };

  const saveHospital = async event => {
    event.preventDefault();
    const body = {
      ...hospitalForm,
      latitude: hospitalForm.latitude === '' ? undefined : Number(hospitalForm.latitude),
      longitude: hospitalForm.longitude === '' ? undefined : Number(hospitalForm.longitude)
    };
    setSavingAction(true);
    setActionError('');
    try {
      const response = editingHospital
        ? await apiRequest(`/admin/hospitals/${editingHospital.id}`, { method: 'PUT', body: JSON.stringify(body) })
        : await apiRequest('/hospitals', { method: 'POST', body: JSON.stringify(body) });
      setHospitals(previous => editingHospital
        ? previous.map(hospital => hospital.id === editingHospital.id ? response.hospital : hospital)
        : [response.hospital, ...previous]);
      setShowHospitalForm(false);
      await loadDashboard();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not save the hospital.');
    } finally {
      setSavingAction(false);
    }
  };

  const savePayment = async event => {
    event.preventDefault();
    setSavingAction(true);
    setActionError('');
    try {
      await apiRequest('/admin/payments', { method: 'POST', body: JSON.stringify(paymentForm) });
      setPaymentForm({ payment_type: 'listing_fee' });
      setShowPaymentForm(false);
      await loadDashboard();
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Could not record the payment.');
    } finally {
      setSavingAction(false);
    }
  };

  const updatePayment = (payment, status) => performAdminAction(() => apiRequest(
    `/admin/payments/${payment.id}/verification`,
    { method: 'PATCH', body: JSON.stringify({ status }) }
  ));

  const tabsWithCounts = tabs.map(tab => {
    if (tab.id === 'listings') return { ...tab, label: `Listing management (${Number(summary.pendingCaregivers || 0) + Number(summary.pendingAgencies || 0)} pending)` };
    if (tab.id === 'payments') return { ...tab, label: `Payments (${summary.pendingPayments ?? 0} pending)` };
    return tab;
  });

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-cyan-700">
              <ShieldCheck className="h-4 w-4" /> HireLanka Care · Administration
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin panel</h1>
            <p className="mt-1 text-sm text-slate-500">Manage listings, payments, hospitals, and platform activity.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Admin workspace
          </span>
        </header>

        {dashboardError && <div role="alert" className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{dashboardError}</span>
          <button type="button" onClick={() => { setDashboardError(''); void loadDashboard().then(loadHospitals).catch(error => setDashboardError(error.message)); }} className="font-semibold underline">Retry</button>
        </div>}
        {actionError && <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          <span>{actionError}</span><button type="button" aria-label="Dismiss error" onClick={() => setActionError('')}><X className="h-4 w-4" /></button>
        </div>}

        <nav aria-label="Admin sections" className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
          {tabsWithCounts.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" onClick={() => { setActiveTab(id); setSearchTerm(''); setActionError(''); }}
              className={`inline-flex shrink-0 items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition-colors ${activeTab === id ? 'bg-cyan-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'}`}>
              <Icon className="h-4 w-4" />{label}
            </button>
          ))}
        </nav>

        {activeTab === 'overview' && <section className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Total caregivers" value={summary.totalCaregivers} note={`${summary.verifiedCaregivers ?? 0} verified`} icon={Users} />
            <Metric label="Agencies" value={summary.totalAgencies} note={`${summary.pendingAgencies ?? 0} awaiting approval`} icon={Building2} />
            <Metric label="Pending approvals" value={Number(summary.pendingCaregivers || 0) + Number(summary.pendingAgencies || 0)} note={`${summary.pendingPayments ?? 0} payments to verify`} icon={ShieldCheck} accent="text-amber-700" />
            <Metric label="Verified revenue" value={money(verifiedRevenue)} note="Listing fees and subscriptions" icon={CircleDollarSign} accent="text-emerald-700" />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
              <div className="mb-5 flex items-start justify-between">
                <div><h2 className="font-bold text-slate-900">Needs attention</h2><p className="mt-1 text-xs text-slate-500">Items awaiting an administrator decision</p></div>
                <button type="button" onClick={() => setActiveTab('listings')} className="text-xs font-semibold text-cyan-700 hover:underline">Review listings</button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[['Caregivers', summary.pendingCaregivers], ['Agencies', summary.pendingAgencies], ['Payments', summary.pendingPayments], ['Reviews', summary.pendingReviews]].map(([label, count]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-2xl font-bold text-slate-900">{count ?? 0}</p></div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">Marketplace</h2>
              <dl className="mt-4 space-y-3 text-sm">
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Hospitals</dt><dd className="font-semibold text-slate-900">{summary.totalHospitals ?? hospitals.length}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Family inquiries</dt><dd className="font-semibold text-slate-900">{summary.totalInquiries ?? '—'}</dd></div>
                <div className="flex justify-between gap-3"><dt className="text-slate-500">Reviews</dt><dd className="font-semibold text-slate-900">{summary.totalReviews ?? reviews.length}</dd></div>
              </dl>
            </div>
          </div>
        </section>}

        {activeTab === 'listings' && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
            <div><h2 className="text-lg font-bold text-slate-900">Listing review queue</h2><p className="mt-1 text-sm text-slate-500">Approve or reject caregiver and agency profiles.</p></div>
            <label className="relative block w-full md:w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search names or email" className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-600" />
            </label>
          </div>
          <div className="flex gap-2 border-b border-slate-200">
            {[
              ['caregivers', `Caregivers (${caregivers.length})`],
              ['agencies', `Agencies (${agencies.length})`]
            ].map(([type, label]) => <button key={type} type="button" onClick={() => setListingType(type)} className={`border-b-2 px-3 py-2 text-sm font-semibold ${listingType === type ? 'border-cyan-700 text-cyan-800' : 'border-transparent text-slate-500'}`}>{label}</button>)}
          </div>
          {listingType === 'caregivers' ? (
            visibleCaregivers.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
              <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="px-3 py-3">Caregiver</th><th className="px-3 py-3">Experience</th><th className="px-3 py-3">Rate / day</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Decision</th></tr></thead>
              <tbody className="divide-y divide-slate-100">{visibleCaregivers.map(person => <tr key={person.id}>
                <td className="px-3 py-4"><p className="font-semibold text-slate-900">{person.fullName}</p><p className="text-xs text-slate-500">{person.email}</p></td>
                <td className="px-3 py-4 text-slate-600">{person.experienceYears ?? 0} yrs · {person.age ?? '—'} yrs old</td>
                <td className="px-3 py-4 font-medium text-slate-700">{money(person.pricePerDay)}</td>
                <td className="px-3 py-4"><StatusBadge status={person.approvalStatus || (person.isVerified ? 'approved' : 'pending')}>{person.approvalStatus || (person.isVerified ? 'approved' : 'pending')}</StatusBadge></td>
                <td className="px-3 py-4"><div className="flex justify-end gap-2">
                  <button disabled={savingAction || person.approvalStatus === 'approved'} onClick={() => void performAdminAction(() => apiRequest(`/admin/caregivers/${person.id}/decision`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }))} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Approve</button>
                  <button disabled={savingAction || person.approvalStatus === 'rejected'} onClick={() => void performAdminAction(() => apiRequest(`/admin/caregivers/${person.id}/decision`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) }))} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40">Reject</button>
                </div></td>
              </tr>)}</tbody>
            </table></div> : <EmptyState>No caregiver listings match this search.</EmptyState>
          ) : (visibleAgencies.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="px-3 py-3">Agency</th><th className="px-3 py-3">Registration</th><th className="px-3 py-3">Hospital</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Decision</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{visibleAgencies.map(agency => <tr key={agency.id}>
              <td className="px-3 py-4"><p className="font-semibold text-slate-900">{agency.agencyName}</p><p className="text-xs text-slate-500">{agency.email}</p></td>
              <td className="px-3 py-4 text-slate-600">{agency.registrationNumber || 'Not provided'}</td><td className="px-3 py-4 text-slate-600">{agency.hospitalName || '—'}</td>
              <td className="px-3 py-4"><StatusBadge status={agency.approvalStatus || (agency.isVerified ? 'approved' : 'pending')}>{agency.approvalStatus || (agency.isVerified ? 'approved' : 'pending')}</StatusBadge></td>
              <td className="px-3 py-4"><div className="flex justify-end gap-2">
                <button disabled={savingAction || agency.approvalStatus === 'approved'} onClick={() => void performAdminAction(() => apiRequest(`/admin/agencies/${agency.id}/decision`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) }))} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Approve</button>
                <button disabled={savingAction || agency.approvalStatus === 'rejected'} onClick={() => void performAdminAction(() => apiRequest(`/admin/agencies/${agency.id}/decision`, { method: 'PATCH', body: JSON.stringify({ status: 'rejected' }) }))} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40">Reject</button>
              </div></td>
            </tr>)}</tbody>
          </table></div> : <EmptyState>No agency listings match this search.</EmptyState>)}
        </section>}

        {activeTab === 'payments' && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div><h2 className="text-lg font-bold text-slate-900">Listing fees & subscriptions</h2><p className="mt-1 text-sm text-slate-500">Record offline payments, then verify or reject them. No online payment gateway is connected.</p></div>
            <button type="button" onClick={() => setShowPaymentForm(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800"><Plus className="h-4 w-4" /> Record payment</button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Metric label="Verified revenue" value={money(verifiedRevenue)} icon={CircleDollarSign} accent="text-emerald-700" />
            <Metric label="Awaiting verification" value={summary.pendingPayments ?? 0} icon={ClipboardList} accent="text-amber-700" />
            <Metric label="Payment records" value={payments.length} icon={FileText} />
          </div>
          <label className="relative block w-full md:w-72"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><input value={searchTerm} onChange={event => setSearchTerm(event.target.value)} placeholder="Search payer or reference" className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-600" /></label>
          {visiblePayments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="px-3 py-3">Payer</th><th className="px-3 py-3">Payment type</th><th className="px-3 py-3">Amount</th><th className="px-3 py-3">Reference</th><th className="px-3 py-3">Status</th><th className="px-3 py-3 text-right">Action</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{visiblePayments.map(payment => <tr key={payment.id}>
              <td className="px-3 py-4"><p className="font-semibold text-slate-900">{payment.payerName}</p><p className="text-xs text-slate-500">{payment.payerEmail || '—'}</p></td>
              <td className="px-3 py-4 capitalize text-slate-600">{payment.paymentType.replace('_', ' ')}</td><td className="px-3 py-4 font-semibold">{money(payment.amount)}</td>
              <td className="px-3 py-4 font-mono text-xs text-slate-600">{payment.reference}</td><td className="px-3 py-4"><StatusBadge status={payment.status}>{payment.status}</StatusBadge></td>
              <td className="px-3 py-4"><div className="flex justify-end gap-2">
                <button disabled={savingAction || payment.status === 'verified'} onClick={() => void updatePayment(payment, 'verified')} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-40">Verify</button>
                <button disabled={savingAction || payment.status === 'rejected'} onClick={() => void updatePayment(payment, 'rejected')} className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-40">Reject</button>
              </div></td>
            </tr>)}</tbody>
          </table></div> : <EmptyState>No payment records yet. Add a received listing fee or subscription payment to begin verification.</EmptyState>}
        </section>}

        {activeTab === 'hospitals' && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-lg font-bold text-slate-900">Hospital directory</h2><p className="mt-1 text-sm text-slate-500">Add, update, or deactivate hospital listings.</p></div>
            <button type="button" onClick={() => openHospitalForm()} className="inline-flex items-center justify-center gap-2 rounded-xl bg-cyan-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-cyan-800"><Plus className="h-4 w-4" /> Add hospital</button>
          </div>
          {hospitals.length ? <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">{hospitals.map(hospital => <article key={hospital.id} className={`rounded-xl border p-4 ${hospital.isActive ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50 opacity-70'}`}>
            <div className="flex items-start justify-between gap-2"><div><h3 className="font-semibold text-slate-900">{hospital.name}</h3><p className="mt-1 flex items-center gap-1 text-xs text-slate-500"><MapPin className="h-3.5 w-3.5" />{hospital.location}, {hospital.district}</p></div><StatusBadge status={hospital.isActive}>{hospital.isActive ? 'Active' : 'Inactive'}</StatusBadge></div>
            <p className="mt-3 text-xs capitalize text-slate-500">{hospital.hospitalType} · {hospital.phone || 'No phone listed'}</p>
            <div className="mt-4 flex gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => openHospitalForm(hospital)} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Pencil className="h-3.5 w-3.5" /> Edit</button>
              <button type="button" disabled={savingAction} onClick={() => void performAdminAction(async () => {
                await apiRequest(`/admin/hospitals/${hospital.id}/activation`, { method: 'PATCH', body: JSON.stringify({ is_active: !hospital.isActive }) });
                await loadHospitals();
              })} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50">{hospital.isActive ? 'Deactivate' : 'Activate'}</button>
            </div>
          </article>)}</div> : <EmptyState>No hospitals found.</EmptyState>}
        </section>}

        {activeTab === 'reports' && <section className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Metric label="Verified revenue" value={money(verifiedRevenue)} note="All verified listing fees and subscriptions" icon={CircleDollarSign} accent="text-emerald-700" />
            <Metric label="Caregiver listings" value={summary.totalCaregivers} note={`${summary.verifiedCaregivers ?? 0} approved`} icon={Users} />
            <Metric label="Agency listings" value={summary.totalAgencies} note={`${agencies.filter(item => item.isVerified).length} approved`} icon={Building2} />
            <Metric label="Total listings" value={Number(summary.totalCaregivers || 0) + Number(summary.totalAgencies || 0)} note="Caregivers and agencies" icon={ClipboardList} />
          </div>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">Verified revenue · last 6 months</h2><p className="mt-1 text-xs text-slate-500">Based on recorded payment dates</p>
              <div className="mt-6 flex h-48 items-end gap-3 border-b border-slate-200 px-1">
                {recentRevenue.map(month => <div key={month.key} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-medium text-slate-500">{month.total ? money(month.total) : ''}</span>
                  <div className="w-full rounded-t-md bg-cyan-600" style={{ height: `${month.total ? Math.max(6, month.total / Math.max(...recentRevenue.map(item => item.total), 1) * 100) : 3}%` }} />
                  <span className="pb-2 text-[11px] text-slate-500">{month.label}</span>
                </div>)}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h2 className="font-bold text-slate-900">Listing approval statistics</h2><p className="mt-1 text-xs text-slate-500">Current approval status</p>
              <div className="mt-6 space-y-5">
                {[['Caregivers', summary.totalCaregivers, summary.verifiedCaregivers], ['Agencies', summary.totalAgencies, agencies.filter(item => item.isVerified).length]].map(([label, total, approved]) => {
                  const percentage = total ? Math.round(Number(approved || 0) / Number(total) * 100) : 0;
                  return <div key={label}><div className="mb-2 flex justify-between text-sm"><span className="font-medium text-slate-700">{label}</span><span className="text-slate-500">{approved || 0} / {total || 0} approved ({percentage}%)</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-cyan-600" style={{ width: `${percentage}%` }} /></div></div>;
                })}
              </div>
            </div>
          </div>
        </section>}

        {activeTab === 'audit' && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div><h2 className="text-lg font-bold text-slate-900">Administrator activity</h2><p className="mt-1 text-sm text-slate-500">Latest recorded administrator actions (up to 200 entries).</p></div>
          {auditLogs.length ? <div className="overflow-x-auto"><table className="w-full min-w-[700px] text-left text-sm">
            <thead><tr className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="px-3 py-3">Action</th><th className="px-3 py-3">Target</th><th className="px-3 py-3">Administrator</th><th className="px-3 py-3">Details</th><th className="px-3 py-3">Date</th></tr></thead>
            <tbody className="divide-y divide-slate-100">{auditLogs.map(log => <tr key={log.id}>
              <td className="px-3 py-4 font-semibold text-slate-800">{log.action.replaceAll('.', ' ')}</td><td className="px-3 py-4 capitalize text-slate-600">{log.targetType}{log.targetId ? ` · ${log.targetId}` : ''}</td>
              <td className="px-3 py-4 text-slate-600">{log.adminName || log.adminEmail || 'Former administrator'}</td><td className="max-w-xs truncate px-3 py-4 font-mono text-xs text-slate-500">{JSON.stringify(log.details || {})}</td>
              <td className="whitespace-nowrap px-3 py-4 text-xs text-slate-500">{new Date(log.createdAt).toLocaleString()}</td>
            </tr>)}</tbody>
          </table></div> : <EmptyState>No administrator actions have been recorded yet.</EmptyState>}
        </section>}

        {activeTab === 'reviews' && <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div><h2 className="text-lg font-bold text-slate-900">Review moderation</h2><p className="mt-1 text-sm text-slate-500">Approve or hide reviews visible on caregiver and agency profiles.</p></div>
          {reviews.length ? <div className="divide-y divide-slate-100">{reviews.map(review => <article key={review.id} className="flex flex-col gap-3 py-4 first:pt-0 sm:flex-row sm:items-start sm:justify-between">
            <div><div className="flex items-center gap-2"><span className="font-semibold text-slate-900">{review.title || 'Review'}</span><StatusBadge status={review.isVerified}>{review.isVerified ? 'Approved' : 'Pending'}</StatusBadge></div><p className="mt-1 text-sm text-slate-700">{review.comment}</p><p className="mt-2 text-xs text-slate-500">{review.reviewerName} · {review.revieweeName} · {new Date(review.createdAt).toLocaleDateString()}</p></div>
            <button type="button" disabled={savingAction} onClick={() => void performAdminAction(() => apiRequest(`/admin/reviews/${review.id}/verification`, { method: 'PATCH', body: JSON.stringify({ is_verified: !review.isVerified }) }))} className="shrink-0 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50">{review.isVerified ? 'Hide review' : 'Approve review'}</button>
          </article>)}</div> : <EmptyState>No reviews found.</EmptyState>}
        </section>}
      </div>

      {showHospitalForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="hospital-dialog-title">
        <form onSubmit={saveHospital} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between"><div><h2 id="hospital-dialog-title" className="text-lg font-bold text-slate-900">{editingHospital ? 'Edit hospital' : 'Add hospital'}</h2><p className="mt-1 text-xs text-slate-500">Coordinates are optional when adding; server geocoding may be used.</p></div><button type="button" aria-label="Close dialog" onClick={() => setShowHospitalForm(false)}><X className="h-5 w-5 text-slate-500" /></button></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[['name', 'Hospital name'], ['location', 'Town / location'], ['district', 'District'], ['phone', 'Phone'], ['latitude', 'Latitude'], ['longitude', 'Longitude']].map(([field, label]) => <label key={field} className="text-xs font-semibold text-slate-700">{label}<input required={['name', 'location', 'district'].includes(field)} type="text" inputMode={['latitude', 'longitude'].includes(field) ? 'decimal' : undefined} value={hospitalForm[field] ?? ''} onChange={event => setHospitalField(field, event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal outline-none focus:border-cyan-600" /></label>)}
            <label className="text-xs font-semibold text-slate-700">Hospital type<select value={hospitalForm.hospital_type || 'government'} onChange={event => setHospitalField('hospital_type', event.target.value)} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal"><option value="government">Government</option><option value="private">Private</option><option value="unknown">Unknown</option></select></label>
          </div>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowHospitalForm(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={savingAction} className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-50">{savingAction ? 'Saving…' : editingHospital ? 'Save changes' : 'Add hospital'}</button></div>
        </form>
      </div>}

      {showPaymentForm && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" role="dialog" aria-modal="true" aria-labelledby="payment-dialog-title">
        <form onSubmit={savePayment} className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-2xl">
          <div className="flex items-center justify-between"><div><h2 id="payment-dialog-title" className="text-lg font-bold text-slate-900">Record received payment</h2><p className="mt-1 text-xs text-slate-500">New records start as pending verification.</p></div><button type="button" aria-label="Close dialog" onClick={() => setShowPaymentForm(false)}><X className="h-5 w-5 text-slate-500" /></button></div>
          <label className="block text-xs font-semibold text-slate-700">Payer name<input required value={paymentForm.payer_name || ''} onChange={event => setPaymentForm(previous => ({ ...previous, payer_name: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
          <label className="block text-xs font-semibold text-slate-700">Payer email<input type="email" value={paymentForm.payer_email || ''} onChange={event => setPaymentForm(previous => ({ ...previous, payer_email: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
          <label className="block text-xs font-semibold text-slate-700">Payment type<select value={paymentForm.payment_type || 'listing_fee'} onChange={event => setPaymentForm(previous => ({ ...previous, payment_type: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal"><option value="listing_fee">Listing fee</option><option value="subscription">Subscription</option></select></label>
          <label className="block text-xs font-semibold text-slate-700">Amount (LKR)<input required min="0.01" step="0.01" type="number" value={paymentForm.amount || ''} onChange={event => setPaymentForm(previous => ({ ...previous, amount: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
          <label className="block text-xs font-semibold text-slate-700">Receipt / transfer reference<input required value={paymentForm.reference || ''} onChange={event => setPaymentForm(previous => ({ ...previous, reference: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-normal" /></label>
          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" onClick={() => setShowPaymentForm(false)} className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Cancel</button><button type="submit" disabled={savingAction} className="rounded-lg bg-cyan-700 px-4 py-2 text-sm font-semibold text-white hover:bg-cyan-800 disabled:opacity-50">{savingAction ? 'Saving…' : 'Create pending record'}</button></div>
        </form>
      </div>}
    </div>
  );
};
