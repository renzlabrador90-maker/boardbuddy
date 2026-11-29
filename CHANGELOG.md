# Changelog

## 2026-11-29

- I added real maintenance requests with tenant submission and landlord status updates.
- I added landlord announcements with pinned notices that current tenants can read.
- I added the database tables and ran the migration. The database check, frontend lint, and build passed.

- I updated the dashboard with live room, tenant, bill, and payment figures.
- I added a room capacity chart and alerts for overdue bills, bills due soon, and pending payments.
- I added a Refresh button. Frontend lint and build passed.

- I updated the main SQL schema to include all completed database features.
- I checked the live IDs and all 13 foreign-key links. No broken links, duplicate active assignments, or overfilled rooms were found.
- I tested the SQL schema and features with temporary accounts. I later removed the empty test database.
- I backed up and renumbered the current records and their related IDs, then checked the table links.

- I fixed payment methods being hidden when there were no payable bills.
- I added the tenant's agreed room rent to the Bills page and explained when no bill has been issued.
- I added a Refresh records button and clearer empty messages. Frontend lint and build passed.

- I added bills with due dates, balances, paid totals, and due-soon or overdue warnings.
- I added Cash, GCash, and bank transfer payment submissions with landlord confirmation or rejection.
- I added partial payments and checks for duplicate submissions and overpayments.
- I connected the dashboard to confirmed payments and unpaid bills.
- I tested billing access, balances, payment reviews, and frontend lint and build. The checks passed.

- I added a My room page for tenants with their room photo, agreed rent, capacity, move-in date, property details, and house rules.
- I checked tenant room access, photo loading through the API, frontend lint, and the production build. All checks passed.

- I added private tenant join requests using boarding house codes.
- I added landlord approval, room offers, tenant confirmation, and a past-tenant list.
- I tested the join flow and property access checks with temporary accounts. The tests passed.

- I added boarding house settings with a photo, address, contact number, and house rules.
- I connected the Rooms and Tenants pages to MySQL.
- I added tenant invitations, room assignments, agreed rent, and move-out records.
- I added profile editing and profile photo uploads, replacement, and removal.
- I connected dashboard room figures to saved records.
- I checked the property features with temporary accounts and removed the test records afterward.
- I ran frontend lint and build checks, and both passed.

## 2026-11-28

- I updated the sidebar, top bar, and shared page layout.
- I removed the sample data from my dashboard and added empty states for records I will add later.
- I built the UI layouts for Announcements, Payments, Profile, Bills, and Maintenance.
- I updated the login page to match the new BoardBuddy colors and layout.
- I ran frontend lint and build checks, and both passed.

## 2026-11-25

- I checked my existing frontend and wrote down what works and what is still missing.
- I added `.gitignore` so Git does not save my `.env` file, installed packages, build files, logs, or database backups.
- I saved my project to my public GitHub repository on the `main` branch.
- I confirmed that my dashboard is sample data for the design.
- I fixed `backend/package.json` and added a basic Express server with a working `/api/health` route.
- I added the first MySQL schema and database connection. The database check passed.
- I added real registration and login with password hashing, JWT, role checks, and a Google sign-in option.
- I updated the project notes to match my current progress.
