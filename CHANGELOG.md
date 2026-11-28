# Changelog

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
