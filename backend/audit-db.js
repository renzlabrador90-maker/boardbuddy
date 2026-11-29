// Read-only checks. This script never renumbers IDs or changes records.
const pool = require('./config/db');
function quote(name) { return '`' + name.replace(/`/g, '``') + '`'; }
async function audit() {
  let issues = 0;
  try {
    const [tables] = await pool.query("SELECT TABLE_NAME AS name,AUTO_INCREMENT AS next_id FROM information_schema.TABLES WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME");
    const [keys] = await pool.query("SELECT TABLE_NAME AS child,COLUMN_NAME AS column_name,REFERENCED_TABLE_NAME AS parent,REFERENCED_COLUMN_NAME AS parent_column FROM information_schema.KEY_COLUMN_USAGE WHERE TABLE_SCHEMA=DATABASE() AND REFERENCED_TABLE_NAME IS NOT NULL");
    const [columns] = await pool.query("SELECT TABLE_NAME AS name,COLUMN_NAME AS column_name FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=DATABASE() AND EXTRA LIKE '%auto_increment%'");
    for (const table of tables) {
      const id = columns.find(c => c.name === table.name);
      const [counts] = await pool.query(`SELECT COUNT(*) AS records${id ? `,MIN(${quote(id.column_name)}) AS first_id,MAX(${quote(id.column_name)}) AS last_id` : ''} FROM ${quote(table.name)}`);
      const result = {table:table.name,...counts[0],next_id:table.next_id};
      if(id && table.next_id !== null && Number(table.next_id)<=Number(counts[0].last_id)) { result.issue='Next ID is not above the last record'; issues++; }
      console.log(JSON.stringify(result));
    }
    for (const key of keys) {
      const [rows] = await pool.query(`SELECT COUNT(*) AS missing FROM ${quote(key.child)} c LEFT JOIN ${quote(key.parent)} p ON c.${quote(key.column_name)}=p.${quote(key.parent_column)} WHERE c.${quote(key.column_name)} IS NOT NULL AND p.${quote(key.parent_column)} IS NULL`);
      if(Number(rows[0].missing)>0) {issues++;console.log(`BROKEN LINK: ${key.child}.${key.column_name}: ${rows[0].missing}`);}
    }
    const [roles] = await pool.query("SELECT (SELECT COUNT(*) FROM rooms r JOIN users u ON u.id=r.landlord_id WHERE u.role<>'landlord') AS wrong_room_owners,(SELECT COUNT(*) FROM room_assignments a JOIN users u ON u.id=a.tenant_id WHERE u.role<>'tenant') AS wrong_tenant_roles");
    const [duplicates] = await pool.query('SELECT COUNT(*) AS duplicate_tenants FROM (SELECT tenant_id FROM room_assignments WHERE move_out_date IS NULL GROUP BY tenant_id HAVING COUNT(*)>1) x');
    const [capacity] = await pool.query('SELECT COUNT(*) AS over_capacity FROM (SELECT r.id FROM rooms r JOIN room_assignments a ON a.room_id=r.id AND a.move_out_date IS NULL GROUP BY r.id,r.capacity HAVING COUNT(*)>r.capacity) x');
    const checks = {...roles[0],...duplicates[0],...capacity[0]};
    console.log(JSON.stringify(checks));
    issues += Object.values(checks).filter(value=>Number(value)>0).length;
    console.log(`${keys.length} foreign-key links checked. ${issues} issue(s) found. ID gaps alone are normal.`);
    if(issues) process.exitCode=1;
  } finally { await pool.end(); }
}
audit().catch(error=>{console.error(error.code || error.message);process.exitCode=1;});
