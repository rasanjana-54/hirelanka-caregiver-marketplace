<div align="center">

</div>



# CareLanka

This repository contains the CareLanka web app, administrator app, and Express API.



## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`

2. Run the marketplace web app:
   `npm run dev`

3. Run the standalone admin scaffold (in another terminal):
   `npm run dev:admin`

## PostgreSQL and Express API

1. Install PostgreSQL locally or create an AWS RDS PostgreSQL instance. Copy `.env.example` to `.env` and set `DATABASE_URL` and a long random `JWT_SECRET`. `CLIENT_ORIGIN` accepts comma-separated origins for Vite on ports 3000 and 3001. Keep `.env` out of source control.
2. Enable the Google Maps Geocoding API and set `GOOGLE_MAPS_API_KEY` in `.env`. The key is used by Express and must not use a `VITE_` prefix.
3. Create the database named in `DATABASE_URL`, then run:

   ```powershell
   npm run db:migrate
   ```

   This creates the relational tables/indexes and inserts the Sri Lankan hospital catalog and safe sample profiles. The supplied sample accounts have random, unusable passwords; create accounts through registration.

   The catalog includes hospital labels from the [Kaggle Hospital Records dataset](https://www.kaggle.com/datasets/mrnize/hospital-records/data) as searchable aliases. The dataset describes simulated admissions; patient admission records are not imported. The dataset's "Kurunegala Base Hospital" label is shown as an alias for the catalog's Teaching Hospital Kurunegala entry. Its coordinates are from [OpenStreetMap](https://www.openstreetmap.org/copyright). Rerun `npm run db:migrate` on an existing database to add the hospital.

   The catalog also includes 371 named, geocoded hospital records from `sri_lanka_hospitals.csv`. Districts were assigned using OpenStreetMap-derived Sri Lankan district boundaries distributed by [geoBoundaries](https://www.geoboundaries.org/). Records clearly tagged as pharmacies, laboratories, dental practices, and other non-hospital facilities were excluded; unknown operator types remain marked as unknown. OpenStreetMap data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) and available under the Open Database License (ODbL).

4. Create the first admin from a PowerShell terminal session. Use a unique password of at least 12 characters and do not commit or paste it into a tracked file:

   ```powershell
   $env:ADMIN_EMAIL = 'admin@example.com'
   $env:ADMIN_NAME = 'Platform Administrator'
   $env:ADMIN_PASSWORD = 'use-a-unique-secret-here'
   npm run db:create-admin
   Remove-Item Env:ADMIN_EMAIL, Env:ADMIN_NAME, Env:ADMIN_PASSWORD
   ```

5. Run `npm run server` in one terminal and `npm run dev` in another. Check `http://localhost:5000/api/health`; a healthy response includes `"database":"connected"`.

The frontend uses React Router and a custom date calendar. It sends search, profile, availability, review, inquiry, and hospital operations to the Express API. The API hashes passwords with bcrypt, signs JWTs, uses parameterized PostgreSQL queries, restricts CORS to `CLIENT_ORIGIN`, and applies a 100-request-per-minute API limit.

## Admin panel

Sign in with an admin account created using `npm run db:create-admin`, then open `/admin`. The admin panel supports caregiver and agency listing approvals, review moderation, hospital creation/editing/activation, offline listing-fee and subscription records, payment verification, revenue/listing reports, and administrator audit history. Admin actions and payment records are stored in PostgreSQL by the normal `npm run db:migrate` schema migration.

The standalone admin scaffold is available at `http://localhost:3001`. It shares the API and authentication token with the web app. Its dashboard, listing, payment, report, and audit-log pages use existing administrator API endpoints; administrator-user management is a placeholder until a corresponding API is added. The existing `/admin` experience in the marketplace remains available.

There is no online payment gateway or caregiver-payment processing. Administrators can record offline fee/subscription payments with a receipt or transfer reference; records remain pending until verified or rejected.

## AWS Deployment

Use EC2 (or another Node.js host) for Express and private RDS PostgreSQL for persistence. Allow inbound port 5432 to RDS only from the EC2 security group; do not expose the database publicly. Set `DATABASE_SSL=true`, `DATABASE_URL`, `JWT_SECRET`, `CLIENT_ORIGIN`, `GOOGLE_MAPS_API_KEY`, and `VITE_API_URL` as deployment secrets/configuration. Put the web/API endpoints behind HTTPS (for example, an Application Load Balancer with an ACM certificate), and restrict the Google key to the Geocoding API and the server's egress IP. Run `npm run db:migrate` as a deployment step before starting the API.

## Rename note (HireLanka Care -> CareLanka)

- The default database name in `.env.example` is now `carelanka`. If you already have a `hirelanka` database, keep your existing `DATABASE_URL` or create a new database and run `npm run db:migrate`.
- Sample profile emails changed from `@hirelanka.care` to `@carelanka.care`. On an existing database, re-running `db:migrate` adds the new sample rows next to the old ones; delete the old ones if you do not need them.
- The saved language preference moved from `hirelanka_lang` to `carelanka_lang` (the old value is still read, so nobody loses their setting).
