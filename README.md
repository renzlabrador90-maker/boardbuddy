# BoardBuddy

BoardBuddy is my web project for managing a boarding house. I am building it for landlords and tenants.

## What works now

- I added registration and login for landlord and tenant accounts. An account can use a username without an email address.
- I connected the backend to MySQL and created the first tables for users, rooms, and room assignments.
- I added a Google sign-in option. The button appears when I set a Google client ID.
- I updated the frontend layout and login page. The dashboard and feature pages show saved records, with empty states when there are no records yet.

I can save boarding house details, manage rooms, invite tenants by username or email, and record move-outs. Tenants can browse rooms and apply for one. Landlords review applications and can offer a room. Tenants accept room offers from their Profile page. I can also update my name, contact number, and profile photo. Room availability and dashboard figures use saved records.

Bills and payments now save real records. Landlords create bills and review payment submissions. Tenants can record Cash, GCash, or bank transfer payments, including partial payments. BoardBuddy records payments but does not transfer money. Only confirmed payments reduce the bill balance.

Tenants can send maintenance requests, and landlords can update their status. Landlords can also post and pin announcements for their current tenants. Each landlord account manages one boarding house for now.

## Tools I use

- Frontend: React, Vite, Tailwind CSS, React Router, Axios, and Lucide React
- Backend: Node.js, Express, MySQL2, bcrypt, and JWT
- Database: MySQL

## Run BoardBuddy locally

1. Start MySQL. For a new database, run `backend/database/schema.sql` in MySQL Workbench. If I already made the database before adding Google sign-in, I run `backend/database/add_google_signin.sql` once instead.
2. Add my own database settings to `backend/.env`: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME`. I also set `JWT_SECRET` to a random value of at least 32 bytes. `PORT=5000` and `FRONTEND_URL=http://localhost:5173` are the local defaults. `GOOGLE_CLIENT_ID` is needed only for Google sign-in.
3. In `backend/`, run `npm ci`, `npm run db:migrate`, `npm run db:check`, and `npm run dev`. The migration adds the current feature tables without removing existing records.
4. In `frontend/`, run `npm ci` and `npm run dev`. Open the local address shown by Vite.

The frontend sends API requests to `http://localhost:5000/api`. In `frontend/`, I can run `npm run lint` and `npm run build` to check my changes.

## Add my boarding house details

1. As a landlord, open **Boarding house** and save the name, address, contact number, photo, and house rules.
2. Open **Rooms** to add room numbers, capacity, photos, and monthly rent.
3. Open **Tenants** to invite a tenant using their username or account email, room, move-in date, and agreed rent. Invitations appear inside BoardBuddy; no email is sent.
4. As a tenant, open **Profile** to accept or decline an invitation and view room details. Accepting reserves a space immediately, including when the move-in date is later.
5. In **Profile**, choose a JPEG or PNG photo under 2 MB, then click **Save profile**. I can replace or remove it later.

I use only my BoardBuddy database. I run `npm run db:audit` in `backend/` to check records and table links without changing IDs. Write tests are skipped by default because temporary records advance MySQL ID counters. Photos are stored in MySQL for this local version. More details are in [the database guide](backend/database/DATABASE.md).

I keep `backend/.env`, passwords, and real tenant data out of GitHub. I record completed work and test results in [PROGRESS.md](PROGRESS.md).
