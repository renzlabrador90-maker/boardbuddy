# BoardBuddy

BoardBuddy is my web project for managing a boarding house. I am building it for landlords and tenants.

## What works now

- I added real email registration and login for Landlord and Tenant accounts.
- I connected the backend to MySQL and created the first tables for users, rooms, and room assignments.
- I added a Google sign-in option. The button appears when I set a Google client ID.
- I updated the frontend layout and login page. The dashboard and feature pages show empty states instead of made-up records.

The room, tenant, bill, payment, maintenance, and announcement features still need real data and backend routes. The Rooms and Tenants pages are still placeholders.

## Tools I use

- Frontend: React, Vite, Tailwind CSS, React Router, Axios, and Lucide React
- Backend: Node.js, Express, MySQL2, bcrypt, and JWT
- Database: MySQL

## Run BoardBuddy locally

1. Start MySQL. For a new database, run `backend/database/schema.sql` in MySQL Workbench. If I already made the database before adding Google sign-in, I run `backend/database/add_google_signin.sql` once instead.
2. Add my own database settings to `backend/.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. I also set `JWT_SECRET` to a random value of at least 32 bytes. `PORT=5000` and `FRONTEND_URL=http://localhost:5173` are the local defaults. `GOOGLE_CLIENT_ID` is needed only for Google sign-in.
3. In `backend/`, run `npm ci`, `npm run db:check`, and `npm run dev`.
4. In `frontend/`, run `npm ci` and `npm run dev`. Open the local address shown by Vite.

The frontend sends API requests to `http://localhost:5000/api`. In `frontend/`, I can run `npm run lint` and `npm run build` to check my changes.

I keep `backend/.env`, passwords, and real tenant data out of GitHub. I record completed work and test results in [PROGRESS.md](PROGRESS.md).
