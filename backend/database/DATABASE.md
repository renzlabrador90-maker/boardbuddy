# BoardBuddy database

I use `schema.sql` to create a new BoardBuddy database. It includes tables for accounts, profiles, boarding houses, rooms, assignments, invitations, join requests, bills, payments, maintenance requests, and announcements.

For an existing database, I run `npm run db:migrate` from the backend folder. This adds missing feature tables without deleting my records. It does not automatically change existing column definitions. The older `add_google_signin.sql` is only for databases created before Google sign-in was added.

## IDs

An ID identifies a record. It is not a row number or a room number. A tenant ID refers to the account in `users`. A room ID refers to `rooms`. An assignment ID identifies the connection between a tenant and a room.

IDs can have gaps after tests, deleted records, or failed inserts. I renumbered my current records together with their related IDs after saving a backup. My landlord account is 1, tenant account is 2, room is 1, and room assignment is 1. Tables such as `user_profiles` use the related account ID as their primary key, so they do not need a separate auto-increment ID. Future deleted records can still leave gaps.

I run `npm run db:audit` to check IDs, table links, account roles, and room capacity. This check does not change records.

## Testing

I use only the configured BoardBuddy database. `npm test` skips write tests by default. The explicit command `npm test -- --allow-test-records` creates and removes temporary records in that database and advances its ID counters. I use the read-only audit for normal checks.

I added maintenance requests and announcements to the database. I run `npm run db:migrate` to add their tables to my existing database without deleting my records.
