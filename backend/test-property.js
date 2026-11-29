// Integration check: creates temporary accounts and removes only its own records.
const assert = require('node:assert/strict');
const express = require('express');
// Write tests are opt-in because MySQL does not restore ID counters on deletion.
if (!process.argv.includes('--allow-test-records')) {
  console.log('Write tests skipped. They create temporary records and advance database IDs. Use npm run db:audit for read-only checks.');
  process.exit(0);
}
const pool = require('./config/db');
const jwt = require('jsonwebtoken');
const ids = [];
let server;
async function run() {
  const app = express();
  app.use(express.json({limit:'3mb'}));
  app.use('/api/connections', require('./routes/connections'));
  app.use('/api/finance', require('./routes/finance'));
  app.use('/api', require('./routes/property'));
  server = await new Promise(resolve => { const s=app.listen(0,'127.0.0.1',()=>resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function account(role, suffix) {
    const email=`bb-test-${Date.now()}-${suffix}@example.invalid`;
    const [result]=await pool.execute('INSERT INTO users(full_name,email,password_hash,role) VALUES (?,?,?,?)',['Temporary test',email,'not-a-login-password',role]);
    ids.push(result.insertId);
    return {id:result.insertId,email,token:jwt.sign({},process.env.JWT_SECRET,{algorithm:'HS256',issuer:'boardbuddy-records-v2',subject:String(result.insertId),expiresIn:'5m'})};
  }
  async function request(user,method,path,body,status=200) {
    const response=await fetch(base+path,{method,headers:{'Content-Type':'application/json',...(user?{Authorization:`Bearer ${user.token}`}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const data=await response.json();
    assert.equal(response.status,status,`${method} ${path}: ${JSON.stringify(data)}`);
    return data;
  }
  const owner=await account('landlord','owner'),other=await account('landlord','other'),tenant=await account('tenant','tenant'),second=await account('tenant','second');
  await request(null,'GET','/rooms',undefined,401);
  await request(tenant,'GET','/rooms',undefined,403);
  const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a7YQAAAAASUVORK5CYII=';
  await request(owner,'PUT','/property',{name:'Temporary house',address:'Test address',phone:'',house_rules:'Test rule',photo:image});
  assert.equal((await request(owner,'GET','/property')).name,'Temporary house');
  assert.equal(await request(other,'GET','/property'),null);
  await request(other,'PUT','/property',{name:'Other temporary house',address:'Test address',phone:'',house_rules:'',photo:null});
  const room=await request(owner,'POST','/rooms',{room_number:'Test 1',capacity:1,monthly_rent:1000,photo:image});
  await request(other,'PUT',`/rooms/${room.id}`,{room_number:'Changed',capacity:1,monthly_rent:1000},404);
  await request(owner,'POST','/rooms',{room_number:'Test 1',capacity:1,monthly_rent:1000},409);
  await request(owner,'POST','/rooms',{room_number:'Invalid',capacity:0,monthly_rent:1000},400);
  await request(tenant,'PUT','/profile',{full_name:'Test tenant',phone:'123',photo:image});
  assert.equal((await request(tenant,'GET','/profile')).photo,image);
  await request(tenant,'PUT','/profile',{full_name:'Test tenant',phone:'',photo:'data:image/png;base64,YmFk'},400);
  await request(tenant,'PUT','/profile',{full_name:'Test tenant',phone:'',photo:null});
  assert.equal((await request(tenant,'GET','/profile')).photo,null);
  await request(owner,'POST','/invitations',{email:tenant.email,room_id:room.id,move_in_date:'2026-02-30',agreed_rent:900},400);
  await request(owner,'POST','/invitations',{email:tenant.email,room_id:room.id,move_in_date:'2026-01-01',agreed_rent:900},201);
  await request(owner,'POST','/invitations',{email:second.email,room_id:room.id,move_in_date:'2026-01-01',agreed_rent:900},201);
  const invite=(await request(tenant,'GET','/tenancy')).invitations[0];
  await request(second,'POST',`/invitations/${invite.id}/respond`,{action:'accepted'},404);
  await request(tenant,'POST',`/invitations/${invite.id}/respond`,{action:'accepted'});
  const secondInvite=(await request(second,'GET','/tenancy')).invitations[0];
  await request(second,'POST',`/invitations/${secondInvite.id}/respond`,{action:'accepted'},409);
  assert.equal((await request(tenant,'GET','/tenancy')).assignment.agreed_rent,'900.00');
  assert.equal((await request(tenant,'GET','/tenancy')).assignment.photo,image);
  assert.equal((await request(tenant,'GET','/tenancy')).assignment.capacity,1);
  assert.equal((await request(second,'GET','/tenancy')).assignment,null);
  assert.equal((await request(other,'GET','/tenants')).tenants.length,0);
  assert.equal((await request(owner,'GET','/property-overview')).occupied,1);
  const assignment=(await request(owner,'GET','/tenants')).tenants[0];
  {
  const billBody={assignment_id:assignment.id,title:'Test rent',billing_period:'2026-01',amount:'100.10',due_date:'2026-01-02'};
  await request(tenant,'POST','/finance/bills',billBody,403);
  await request(other,'POST','/finance/bills',billBody,404);
  const bill=await request(owner,'POST','/finance/bills',billBody,201);
  await request(owner,'POST','/finance/bills',billBody,409);
  assert.equal((await request(second,'GET','/finance')).bills.length,0);
  assert.equal((await request(other,'GET','/finance')).bills.length,0);
  const paymentBody={bill_id:bill.id,amount:'40.05',method:'GCash',reference:'TEST-ONLY',submission_key:require('node:crypto').randomUUID()};
  await request(second,'POST','/finance/payments',paymentBody,404);
  await request(tenant,'POST','/finance/payments',{...paymentBody,reference:''},400);
  const payment=await request(tenant,'POST','/finance/payments',paymentBody,201);
  await request(tenant,'POST','/finance/payments',paymentBody);
  assert.equal((await request(tenant,'GET','/finance')).summary.outstanding,100.10);
  await request(other,'POST',`/finance/payments/${payment.id}/review`,{status:'Paid'},404);
  await request(tenant,'POST',`/finance/payments/${payment.id}/review`,{status:'Paid'},403);
  await request(owner,'POST',`/finance/payments/${payment.id}/review`,{status:'Paid'});
  await request(owner,'POST',`/finance/payments/${payment.id}/review`,{status:'Paid'},409);
  assert.equal((await request(tenant,'GET','/finance')).summary.outstanding,60.05);
  const pending=await request(tenant,'POST','/finance/payments',{...paymentBody,amount:'60.05',method:'Cash',reference:'',submission_key:require('node:crypto').randomUUID()},201);
  await request(tenant,'POST','/finance/payments',{...paymentBody,amount:'0.01',submission_key:require('node:crypto').randomUUID()},409);
  await request(owner,'POST',`/finance/payments/${pending.id}/review`,{status:'Rejected'},400);
  await request(owner,'POST',`/finance/payments/${pending.id}/review`,{status:'Rejected',review_note:'Test correction'});
  const finalPayment=await request(tenant,'POST','/finance/payments',{...paymentBody,amount:'60.05',method:'Bank Transfer',submission_key:require('node:crypto').randomUUID()},201);
  await request(owner,'POST',`/finance/payments/${finalPayment.id}/review`,{status:'Paid'});
  const finance=(await request(tenant,'GET','/finance'));
  assert.equal(finance.summary.outstanding,0);
  assert.equal(finance.summary.paid_bills,1);
  assert.equal(finance.bills[0].status,'Paid');
  console.log('PASS: private billing, exact partial balances, payment methods, retry protection, rejection, overpayment protection, and confirmed payment totals.');
  }
  await request(other,'POST',`/tenants/${assignment.id}/move-out`,{move_out_date:'2026-01-02'},400);
  await request(owner,'POST',`/tenants/${assignment.id}/move-out`,{move_out_date:'2099-01-01'},400);
  await request(owner,'POST',`/tenants/${assignment.id}/move-out`,{move_out_date:'2026-01-02'});
  await request(second,'POST',`/invitations/${secondInvite.id}/respond`,{action:'accepted'});
  assert.equal((await request(owner,'GET','/rooms'))[0].occupied,1);
  console.log('PASS: property and room persistence, profile photo save/remove, role and ownership checks, invitation acceptance, full-room protection, move-out, and dashboard counts.');
  const joiner=await account('tenant','joiner');
  const code=await request(owner,'POST','/connections/code',{});
  await request(joiner,'POST','/connections',{code:code.code},201);
  await request(joiner,'POST','/connections',{code:code.code},409);
  assert.equal((await request(other,'GET','/connections')).length,0);
  const pending=(await request(owner,'GET','/connections'))[0];
  await request(other,'POST',`/connections/${pending.id}/respond`,{action:'declined'},404);
  const freeRoom=await request(owner,'POST','/rooms',{room_number:'Join room',capacity:1,monthly_rent:800});
  await request(owner,'POST',`/connections/${pending.id}/respond`,{action:'approved',room_id:freeRoom.id,move_in_date:'2026-01-01',agreed_rent:800});
  const offer=(await request(joiner,'GET','/tenancy')).invitations[0];
  await request(joiner,'POST',`/invitations/${offer.id}/respond`,{action:'accepted'});
  assert.equal((await request(joiner,'GET','/tenancy')).assignment.room_number,'Join room');
  assert.equal((await request(owner,'GET','/connections/past')).length,1);
  assert.equal((await request(other,'GET','/connections/past')).length,0);
  await request(joiner,'GET','/connections/code',undefined,403);
  console.log('PASS: join codes, duplicate requests, landlord approval, tenant confirmation, private request and past-tenant lists.');
}
async function cleanup() {
  if (server) await new Promise(resolve=>server.close(resolve));
  if (ids.length) {
    const placeholders=ids.map(()=>'?').join(',');
    await pool.execute(`DELETE p FROM payments p JOIN bills b ON b.id=p.bill_id JOIN room_assignments a ON a.id=b.assignment_id WHERE a.tenant_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE b FROM bills b JOIN room_assignments a ON a.id=b.assignment_id WHERE a.tenant_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE FROM property_join_requests WHERE landlord_id IN (${placeholders}) OR tenant_id IN (${placeholders})`,[...ids,...ids]);
    await pool.execute(`DELETE FROM property_join_codes WHERE landlord_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE d FROM assignment_details d JOIN room_assignments a ON a.id=d.assignment_id WHERE a.tenant_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE FROM room_assignments WHERE tenant_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE i FROM tenant_invitations i JOIN rooms r ON r.id=i.room_id WHERE r.landlord_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE FROM rooms WHERE landlord_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE FROM properties WHERE landlord_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE FROM user_profiles WHERE user_id IN (${placeholders})`,ids);
    await pool.execute(`DELETE FROM users WHERE id IN (${placeholders})`,ids);
    console.log('Temporary test records removed.');
  }
  await pool.end();
}
run().catch(error=>{console.error(error);process.exitCode=1;}).finally(cleanup);
