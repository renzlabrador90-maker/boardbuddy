const fs = require('node:fs');
const path = require('node:path');
const pool = require('./config/db');
async function migrate() {
  try {
    for (const file of ['property_features.sql', 'finance.sql', 'payment_details.sql', 'maintenance.sql', 'maintenance_photos.sql', 'maintenance_comments.sql', 'announcements.sql', 'announcement_comments.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, 'database', file), 'utf8');
      for (const statement of sql.split(';').filter(s => s.trim())) await pool.query(statement);
    }
    const [authorColumns] = await pool.query("SHOW COLUMNS FROM announcements LIKE 'author_id'");
    if (!authorColumns.length) await pool.query('ALTER TABLE announcements ADD COLUMN author_id INT UNSIGNED NULL AFTER landlord_id');
    const [authorIndexes] = await pool.query("SHOW INDEX FROM announcements WHERE Key_name = 'idx_announcements_author'");
    if (!authorIndexes.length) await pool.query('ALTER TABLE announcements ADD INDEX idx_announcements_author (author_id)');
    const [authorForeignKeys] = await pool.query("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'announcements' AND CONSTRAINT_NAME = 'fk_announcements_author'");
    if (!authorForeignKeys.length) await pool.query('ALTER TABLE announcements ADD CONSTRAINT fk_announcements_author FOREIGN KEY (author_id) REFERENCES users(id) ON DELETE RESTRICT');
    const [usernameColumns] = await pool.query("SHOW COLUMNS FROM users LIKE 'username'");
    if (!usernameColumns.length) await pool.query('ALTER TABLE users ADD COLUMN username VARCHAR(30) NULL AFTER full_name');
    const [emailColumns] = await pool.query("SHOW COLUMNS FROM users LIKE 'email'");
    if (emailColumns[0].Null === 'NO') await pool.query('ALTER TABLE users MODIFY COLUMN email VARCHAR(255) NULL');
    const [usernameIndexes] = await pool.query("SHOW INDEX FROM users WHERE Key_name = 'uq_users_username'");
    if (!usernameIndexes.length) await pool.query('ALTER TABLE users ADD UNIQUE KEY uq_users_username (username)');
    const [authVersionColumns] = await pool.query("SHOW COLUMNS FROM users LIKE 'auth_version'");
    if (!authVersionColumns.length) await pool.query('ALTER TABLE users ADD COLUMN auth_version INT UNSIGNED NOT NULL DEFAULT 0 AFTER password_hash');
    const recoverySql = fs.readFileSync(path.join(__dirname, 'database', 'password_recovery.sql'), 'utf8');
    for (const statement of recoverySql.split(';').filter(s => s.trim())) await pool.query(statement);

    const [tenantIdColumns] = await pool.query("SHOW COLUMNS FROM tenant_invitations LIKE 'tenant_id'");
    if (!tenantIdColumns.length) await pool.query('ALTER TABLE tenant_invitations ADD COLUMN tenant_id INT UNSIGNED NULL AFTER room_id');
    const [inviteEmailColumns] = await pool.query("SHOW COLUMNS FROM tenant_invitations LIKE 'email'");
    if (inviteEmailColumns[0].Null === 'NO') await pool.query('ALTER TABLE tenant_invitations MODIFY COLUMN email VARCHAR(255) NULL');
    const [tenantIndexes] = await pool.query("SHOW INDEX FROM tenant_invitations WHERE Key_name = 'idx_invitations_tenant'");
    if (!tenantIndexes.length) await pool.query('ALTER TABLE tenant_invitations ADD INDEX idx_invitations_tenant (tenant_id, status)');
    const [tenantForeignKeys] = await pool.query("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tenant_invitations' AND CONSTRAINT_NAME = 'fk_invitations_tenant'");
    if (!tenantForeignKeys.length) await pool.query('ALTER TABLE tenant_invitations ADD CONSTRAINT fk_invitations_tenant FOREIGN KEY (tenant_id) REFERENCES users(id)');
    const [recipientChecks] = await pool.query("SELECT CONSTRAINT_NAME FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'tenant_invitations' AND CONSTRAINT_NAME = 'chk_invitation_recipient'");
    if (!recipientChecks.length) await pool.query('ALTER TABLE tenant_invitations ADD CONSTRAINT chk_invitation_recipient CHECK (tenant_id IS NOT NULL OR email IS NOT NULL)');
    const [descriptionColumns] = await pool.query("SHOW COLUMNS FROM rooms LIKE 'description'");
    if (!descriptionColumns.length) await pool.query('ALTER TABLE rooms ADD COLUMN description TEXT NULL');
    const [amenitiesColumns] = await pool.query("SHOW COLUMNS FROM rooms LIKE 'amenities'");
    if (!amenitiesColumns.length) await pool.query('ALTER TABLE rooms ADD COLUMN amenities TEXT NULL');
    const applicationSql = fs.readFileSync(path.join(__dirname, 'database', 'room_applications.sql'), 'utf8');
    for (const statement of applicationSql.split(';').filter(s => s.trim())) await pool.query(statement);
    console.log('BoardBuddy feature tables are ready. Existing records were kept.');
  } finally { await pool.end(); }
}
migrate().catch(error => { console.error(error.code || error.message || 'Unable to connect to MySQL.'); process.exitCode = 1; });
