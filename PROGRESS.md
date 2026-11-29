# BoardBuddy Progress

Updated: 2026-11-29

## What I finished

- I added maintenance requests. Tenants can report room issues, and landlords can mark them Pending, In Progress, or Completed.
- I added announcements. Landlords can post and pin notices for their current tenants.

- I updated the dashboard with live property and finance cards, a room capacity chart, and billing alerts.

- I updated the SQL schema and added a read-only database audit.
- I backed up and renumbered the current records and their related IDs. I removed the empty test database.

- I added real bills and payment records. Tenants submit payment details, and landlords confirm receipt or reject the submission with a reason.
- I added due-date warnings, billing status filters, transaction history, and live financial figures on the dashboard.

- I added My room to the tenant menu and dashboard. Tenants can view their own assigned room or open their Profile to join a boarding house.

- I added boarding house join codes, pending requests, and past tenants. Landlords only see requests and records connected to their own property.

- I added boarding house settings and room editing with photos.
- I added tenant invitations that tenants accept from their Profile page.
- I saved room assignments, agreed rent, and move-out dates in MySQL.
- I added profile photo uploads and connected dashboard room figures to saved records.

- I added the first MySQL schema and connected the backend to my local database.
- I added real email registration and login for Landlord and Tenant accounts. I also added the Google sign-in option.
- I updated the frontend layout, sidebar, and top bar.
- I removed the sample dashboard data. The dashboard now shows empty states until real records are added.
- I built UI layouts for Bills, Payments, Maintenance, Announcements, and Profile. These pages do not show made-up records.
- I updated the login page to match the new UI.
- I pushed the UI changes to my public GitHub repository as separate commits.

## What I tested

- I added the two tables to my existing database and checked that BoardBuddy can connect to them.
- I checked that the Maintenance and Announcements lists load for landlord and tenant accounts.
- Frontend lint and build checks passed for the Maintenance and Announcements pages.

- Frontend lint and build checks passed on 2026-11-29.
- The database audit found no broken table links after I renumbered the current records.
- I tested property and room saving, profile photo saving and removal, access checks, room invitations, full-room protection, move-outs, and dashboard room counts. The checks passed, and I removed the temporary test accounts.
- I opened the new property and profile forms in the browser using a temporary account, then removed that account.

- `npm run db:check` connected to MySQL and found the BoardBuddy tables.
- I tested email registration and login with temporary accounts, then removed those accounts.
- `npm run lint` and `npm run build` passed in `frontend/` on 2026-11-28.
- I checked the login page on desktop and at a 390px mobile width.

## Current state

- Boarding house settings, rooms, tenants, profiles, bills, payments, maintenance requests, and announcements now save real records.
- Payment submissions need landlord confirmation. BoardBuddy does not transfer money through GCash or a bank.
- Invitations appear inside BoardBuddy and do not send emails. Each landlord account manages one boarding house.
- Google sign-in needs a live check after the Google client ID is set up.
