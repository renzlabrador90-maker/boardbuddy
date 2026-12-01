const fs = require('node:fs');
const path = require('node:path');
const pool = require('./config/db');
async function migrate() {
  try {
    for (const file of ['property_features.sql', 'finance.sql', 'maintenance.sql', 'maintenance_photos.sql', 'announcements.sql', 'announcement_comments.sql']) {
      const sql = fs.readFileSync(path.join(__dirname, 'database', file), 'utf8');
      for (const statement of sql.split(';').filter(s => s.trim())) await pool.query(statement);
    }
    console.log('BoardBuddy feature tables are ready. Existing records were kept.');
  } finally { await pool.end(); }
}
migrate().catch(error => { console.error(error.code || error.message || 'Unable to connect to MySQL.'); process.exitCode = 1; });
