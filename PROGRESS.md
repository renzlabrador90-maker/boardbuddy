# BoardBuddy Progress

Updated: 2026-11-28

## What I finished

- I added the first MySQL schema and connected the backend to my local database.
- I added real email registration and login for Landlord and Tenant accounts. I also added the Google sign-in option.
- I updated the frontend layout, sidebar, and top bar.
- I removed the sample dashboard data. The dashboard now shows empty states until real records are added.
- I built UI layouts for Bills, Payments, Maintenance, Announcements, and Profile. These pages do not show made-up records.
- I updated the login page to match the new UI.
- I pushed the UI changes to my public GitHub repository as separate commits.

## What I tested

- `npm run db:check` connected to MySQL and found the BoardBuddy tables.
- I tested email registration and login with temporary accounts, then removed those accounts.
- `npm run lint` and `npm run build` passed in `frontend/` on 2026-11-28.
- I checked the login page on desktop and at a 390px mobile width.

## Current state

- The dashboard and feature pages are UI layouts. Bills, payments, maintenance, announcements, rooms, and tenants still need real records and backend routes.
- Google sign-in needs a live check after the Google client ID is set up.
