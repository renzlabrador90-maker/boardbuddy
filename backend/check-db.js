let pool;

async function checkDatabase() {
  try {
    pool = require("./config/db");

    const [databaseRows] = await pool.query("SELECT DATABASE() AS database_name");
    const [tableRows] = await pool.query(
      "SELECT table_name FROM information_schema.tables " +
        "WHERE table_schema = DATABASE() AND table_name IN ('users', 'rooms', 'room_assignments', 'properties', 'landlord_payment_details', 'user_profiles', 'room_photos', 'room_gallery_photos', 'tenant_invitations', 'assignment_details', 'bills', 'payments', 'maintenance_requests', 'maintenance_request_photos', 'maintenance_comments', 'announcements', 'announcement_comments', 'room_applications', 'application_notifications')"
    );

    const found = new Set(tableRows.map((row) => row.TABLE_NAME || row.table_name));
    const missing = ["users", "rooms", "room_assignments", "properties", "landlord_payment_details", "user_profiles", "room_photos", "room_gallery_photos", "tenant_invitations", "assignment_details", "bills", "payments", "maintenance_requests", "maintenance_request_photos", "maintenance_comments", "announcements", "announcement_comments", "room_applications", "application_notifications"].filter(
      (name) => !found.has(name)
    );

    console.log(`Connected to MySQL database: ${databaseRows[0].database_name}`);
    if (missing.length > 0) {
      throw new Error(`Missing tables: ${missing.join(", ")}. Run database/schema.sql for a new database, then npm run db:migrate.`);
    }
    const [accountColumns] = await pool.query("SELECT TABLE_NAME, COLUMN_NAME, IS_NULLABLE FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND ((TABLE_NAME = 'users' AND COLUMN_NAME IN ('username', 'email')) OR (TABLE_NAME = 'tenant_invitations' AND COLUMN_NAME IN ('tenant_id', 'email')))");
    const accountColumn = (table, column) => accountColumns.find(row => row.TABLE_NAME === table && row.COLUMN_NAME === column);
    if (!accountColumn('users', 'username') || accountColumn('users', 'email')?.IS_NULLABLE !== 'YES' || !accountColumn('tenant_invitations', 'tenant_id') || accountColumn('tenant_invitations', 'email')?.IS_NULLABLE !== 'YES') {
      throw new Error('Account tables need an update. Run npm run db:migrate.');
    }
    const [roomColumns] = await pool.query("SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='rooms' AND COLUMN_NAME IN ('description','amenities')");
    if (roomColumns.length !== 2) throw new Error('Room details need an update. Run npm run db:migrate.');
    console.log("BoardBuddy tables are ready.");
  } catch (error) {
    console.error(`Database check failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    if (pool) await pool.end();
  }
}

checkDatabase();
