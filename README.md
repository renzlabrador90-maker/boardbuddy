# BoardBuddy (BB)

**A Web-Based Boarding House Tenant and Rent Management System**

BoardBuddy helps landlords manage rooms, tenants, rent, and maintenance in one website. Tenants can find rooms and keep track of their bills, payments, and requests.

**Live website:** [boardbuddy-oda4.onrender.com](https://boardbuddy-oda4.onrender.com)

## Features

- **Landlords:** Manage boarding house details, rooms, tenants, applications, bills, payment reviews, maintenance requests, and announcements.
- **Tenants:** Browse rooms, apply or accept an invitation, view bills, record payments, report maintenance issues, and post or comment on announcements.
- **Dashboard:** Shows room occupancy, tenants, confirmed payments, unpaid bills, and billing alerts.
- **Accounts:** Landlord and tenant login, optional Google sign-in, profile photos, and password recovery codes.

BoardBuddy records payments but does not transfer money. The landlord creates bills and confirms payments received outside the website.

## Built with

- **Frontend:** React, Vite, and Tailwind CSS
- **Backend:** Node.js and Express
- **Database:** MySQL-compatible SQL (TiDB Cloud for the live website)
- **Hosting:** Render

## Run locally

1. Install Node.js and set up MySQL. For a new database, run [`backend/database/schema.sql`](backend/database/schema.sql). For an existing BoardBuddy database, keep its records and run the migration below.
2. Create `backend/.env` with your own `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `JWT_SECRET`, and `FRONTEND_URL=http://localhost:5173`. The JWT secret must be at least 32 bytes. For TiDB Cloud, also set `DB_SSL_CA=certs/isrgrootx1.pem`. `GOOGLE_CLIENT_ID` is optional for Google sign-in.
3. Start the backend:

   ```powershell
   cd backend
   npm ci
   npm run db:migrate
   npm run db:check
   npm run dev
   ```

4. In a second terminal, start the frontend:

   ```powershell
   cd frontend
   npm ci
   npm run dev
   ```

Open the local URL shown by Vite. The frontend uses `http://localhost:5000/api` by default. Keep `.env` files, passwords, and recovery codes out of GitHub.
