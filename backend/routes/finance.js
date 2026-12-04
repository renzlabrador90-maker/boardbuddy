const router = require('express').Router();
const pool = require('../config/db');
const { requireAuth, requireRole } = require('../middleware/auth');
router.use(requireAuth);
const owner = requireRole('landlord');
const tenant = requireRole('tenant');
const paymentFields = ['gcash_name', 'gcash_number', 'bank_name', 'bank_account_name', 'bank_account_number'];
const blankPaymentDetails = () => Object.fromEntries(paymentFields.map(field => [field, '']));
function fail(message, status=400) { throw Object.assign(new Error(message), {status}); }
function cents(value) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(value))) fail('Enter a valid amount with up to two decimal places.');
  const [whole, fraction=''] = String(value).split('.');
  const result = Number(whole)*100 + Number(fraction.padEnd(2,'0'));
  if(result<=0) fail('Amount must be greater than zero.');
  return result;
}
function utilityCents(value) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(value))) fail('Enter a valid room utility total with up to two decimal places.');
  const [whole, fraction=''] = String(value).split('.');
  return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
function validDate(value) {
  return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value;
}
function scope(user) { return user.role==='landlord' ? 'r.landlord_id' : 'a.tenant_id'; }
const billSelect = `SELECT b.id,b.assignment_id,b.title,b.billing_period,b.amount,DATE_FORMAT(b.due_date,'%Y-%m-%d') AS due_date,
  DATEDIFF(b.due_date,CURRENT_DATE()) AS days_until_due,u.full_name,profile.photo AS tenant_photo,r.room_number,
  details.gcash_name,details.gcash_number,details.bank_name,details.bank_account_name,details.bank_account_number,
  COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.bill_id=b.id AND p.status='Paid'),0) AS paid,
  COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.bill_id=b.id AND p.status='Pending'),0) AS pending
  FROM bills b JOIN room_assignments a ON a.id=b.assignment_id JOIN rooms r ON r.id=a.room_id JOIN users u ON u.id=a.tenant_id LEFT JOIN user_profiles profile ON profile.user_id=u.id LEFT JOIN landlord_payment_details details ON details.landlord_id=r.landlord_id`;
async function billsFor(user) {
  const [rows]=await pool.execute(`${billSelect} WHERE ${scope(user)}=? ORDER BY b.due_date DESC,b.id DESC`,[user.id]);
  return rows.map(row=>{
    const balance=Math.max(0,Math.round(Number(row.amount)*100)-Math.round(Number(row.paid)*100))/100;
    return {...row,balance,available:Math.max(0,Math.round(balance*100)-Math.round(Number(row.pending)*100))/100,
      status:balance===0?'Paid':row.days_until_due<0?'Overdue':row.days_until_due<=7?'Due soon':Number(row.paid)>0?'Partial':'Unpaid'};
  });
}
async function paymentsFor(user) {
  const [rows]=await pool.execute(`SELECT p.id,p.bill_id,p.amount,p.method,p.reference,p.status,p.review_note,p.created_at,p.reviewed_at,b.title,b.billing_period,u.full_name,r.room_number,h.name AS property_name,
    DATE_FORMAT(b.due_date,'%Y-%m-%d') AS due_date,
    (b.due_date<CURRENT_DATE() AND b.amount>COALESCE((SELECT SUM(x.amount) FROM payments x WHERE x.bill_id=b.id AND x.status='Paid'),0)) AS bill_overdue
    FROM payments p JOIN bills b ON b.id=p.bill_id JOIN room_assignments a ON a.id=b.assignment_id JOIN rooms r ON r.id=a.room_id JOIN users u ON u.id=a.tenant_id LEFT JOIN properties h ON h.landlord_id=r.landlord_id
    WHERE ${scope(user)}=? ORDER BY p.created_at DESC,p.id DESC`,[user.id]);
  return rows;
}
router.get('/',async(req,res)=>{
  const [bills,payments]=await Promise.all([billsFor(req.user),paymentsFor(req.user)]);
  let landlordId=req.user.id;
  if(req.user.role==='tenant') {
    const [assignments]=await pool.execute('SELECT r.landlord_id FROM room_assignments a JOIN rooms r ON r.id=a.room_id WHERE a.tenant_id=? AND a.move_out_date IS NULL ORDER BY a.id DESC LIMIT 1',[req.user.id]);
    landlordId=assignments[0]?.landlord_id;
  }
  const [details]=landlordId ? await pool.execute('SELECT gcash_name,gcash_number,bank_name,bank_account_name,bank_account_number FROM landlord_payment_details WHERE landlord_id=?',[landlordId]) : [[]];
  const unpaid=bills.filter(b=>b.balance>0).sort((a,b)=>a.due_date.localeCompare(b.due_date)||a.id-b.id);
  const sum=(list,key)=>list.reduce((n,row)=>n+Math.round(Number(row[key])*100),0)/100;
  res.json({bills,payments,payment_details:details[0] || blankPaymentDetails(),summary:{outstanding:sum(bills,'balance'),collected:sum(bills,'paid'),pending:sum(bills,'pending'),paid_bills:bills.filter(b=>b.balance===0).length,unpaid_bills:unpaid.length,overdue:unpaid.filter(b=>b.status==='Overdue').length,due_soon:unpaid.filter(b=>b.status==='Due soon').length,next_due:unpaid[0]?.due_date || null,current_bill:unpaid[0] || null}});
});
router.put('/payment-details',owner,async(req,res)=>{
  const body=req.body || {};
  const details={};
  for(const field of paymentFields) {
    if(typeof body[field]!=='string') fail('Enter valid payment details.');
    details[field]=body[field].trim();
  }
  if(details.gcash_name.length>100 || details.gcash_number.length>20 || details.bank_name.length>100 || details.bank_account_name.length>100 || details.bank_account_number.length>50) fail('Payment details are too long.');
  if(Boolean(details.gcash_name)!==Boolean(details.gcash_number)) fail('Enter both the GCash name and number, or leave both blank.');
  if(details.gcash_number && !/^09\d{9}$/.test(details.gcash_number)) fail('Enter an 11-digit GCash number starting with 09.');
  if([details.bank_name,details.bank_account_name,details.bank_account_number].some(Boolean) && ![details.bank_name,details.bank_account_name,details.bank_account_number].every(Boolean)) fail('Enter the bank name, account name, and account number together.');
  if(details.bank_account_number && !/^[A-Za-z0-9 -]{4,50}$/.test(details.bank_account_number)) fail('Enter a valid bank account number.');
  await pool.execute('INSERT INTO landlord_payment_details (landlord_id,gcash_name,gcash_number,bank_name,bank_account_name,bank_account_number) VALUES (?,?,?,?,?,?) ON DUPLICATE KEY UPDATE gcash_name=VALUES(gcash_name),gcash_number=VALUES(gcash_number),bank_name=VALUES(bank_name),bank_account_name=VALUES(bank_account_name),bank_account_number=VALUES(bank_account_number)',[req.user.id,...paymentFields.map(field=>details[field])]);
  res.json({message:'Payment details saved. Tenants can now view them.',payment_details:details});
});
router.post('/bills',owner,async(req,res)=>{
  const b=req.body || {};
  const title=typeof b.title==='string'?b.title.trim():'';
  if(!title || title.length>150 || !/^\d{4}-(0[1-9]|1[0-2])$/.test(b.billing_period || '') || !validDate(b.due_date) || !Number.isSafeInteger(Number(b.assignment_id)) || Number(b.assignment_id)<1) fail('Choose a tenant, title, billing month, and valid due date.');
  const amount=(cents(b.amount)/100).toFixed(2);
  const [assignment]=await pool.execute('SELECT a.id FROM room_assignments a JOIN rooms r ON r.id=a.room_id WHERE a.id=? AND r.landlord_id=? AND a.move_out_date IS NULL',[b.assignment_id,req.user.id]);
  if(!assignment.length) fail('Active tenant assignment not found.',404);
  const [result]=await pool.execute('INSERT INTO bills(assignment_id,title,billing_period,amount,due_date) VALUES (?,?,?,?,?)',[b.assignment_id,title,b.billing_period,amount,b.due_date]);
  res.status(201).json({id:result.insertId,message:'Bill created.'});
});
router.post('/utility-bills',owner,async(req,res)=>{
  const body=req.body || {};
  if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(body.billing_period || '') || !validDate(body.due_date)) fail('Choose a billing month and a valid due date.');
  const roomId=Number(body.room_id);
  if(!Number.isSafeInteger(roomId) || roomId<1) fail('Choose a room.');
  const totals={
    electricity:utilityCents(body.electricity_total),
    water:utilityCents(body.water_total),
  };
  if(!totals.electricity && !totals.water) fail('Enter an electricity or water total for this room.');
  if(!Array.isArray(body.shares) || !body.shares.length || body.shares.length>255) fail('Choose active tenants in this room.');
  if(body.shares.some(row=>!row || typeof row!=='object')) fail('Enter a share for each active tenant.');
  const shares=body.shares.map(row=>({
    assignment_id:Number(row.assignment_id),
    electricity:utilityCents(row.electricity),
    water:utilityCents(row.water),
  }));
  if(shares.some(row=>!Number.isSafeInteger(row.assignment_id) || row.assignment_id<1) || new Set(shares.map(row=>row.assignment_id)).size!==shares.length) fail('Choose each active tenant once.');
  if(shares.reduce((sum,row)=>sum+row.electricity,0)!==totals.electricity || shares.reduce((sum,row)=>sum+row.water,0)!==totals.water) fail('Tenant shares must add up to the electricity and water totals.');
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [rooms]=await db.execute('SELECT id FROM rooms WHERE id=? AND landlord_id=? FOR UPDATE',[roomId,req.user.id]);
    if(!rooms.length) fail('Room not found.',404);
    const [active]=await db.execute('SELECT id FROM room_assignments WHERE room_id=? AND move_out_date IS NULL ORDER BY id FOR UPDATE',[roomId]);
    if(!active.length || active.length!==shares.length || active.some(row=>!shares.some(share=>share.assignment_id===row.id))) fail('The active tenant list changed. Refresh the page and try again.',409);
    let count=0;
    for(const share of shares){
      for(const [key,title] of [['electricity','Electricity'],['water','Water']]){
        if(!totals[key] || !share[key]) continue;
        await db.execute('INSERT INTO bills(assignment_id,title,billing_period,amount,due_date) VALUES (?,?,?,?,?)',[share.assignment_id,title,body.billing_period,(share[key]/100).toFixed(2),body.due_date]);
        count++;
      }
    }
    await db.commit();
    res.status(201).json({message:`${count} utility ${count===1?'bill':'bills'} created.`});
  }catch(e){await db.rollback();throw e;}finally{db.release();}
});
router.post('/payments',tenant,async(req,res)=>{
  const b=req.body || {};
  const amount=cents(b.amount);
  const reference=typeof b.reference==='string'?b.reference.trim():'';
  if(!['Cash','GCash','Bank Transfer'].includes(b.method) || reference.length>150 || (b.method!=='Cash' && !reference) || !/^[a-f0-9-]{36}$/i.test(b.submission_key || '') || !Number.isSafeInteger(Number(b.bill_id)) || Number(b.bill_id)<1) fail('Choose a bill and payment method. Electronic payments need a transaction reference.');
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [bill]=await db.execute('SELECT b.* FROM bills b JOIN room_assignments a ON a.id=b.assignment_id WHERE b.id=? AND a.tenant_id=? FOR UPDATE',[b.bill_id,req.user.id]);
    if(!bill.length) fail('Bill not found.',404);
    const [existing]=await db.execute('SELECT id FROM payments WHERE submission_key=? AND bill_id=?',[b.submission_key,b.bill_id]);
    if(existing.length){await db.commit();return res.json({id:existing[0].id,message:'Payment already submitted.'});}
    const [totals]=await db.execute("SELECT COALESCE(SUM(amount),0) AS amount FROM payments WHERE bill_id=? AND status IN ('Pending','Paid')",[b.bill_id]);
    const available=Math.round(Number(bill[0].amount)*100)-Math.round(Number(totals[0].amount)*100);
    if(amount>available) fail('This amount exceeds the remaining balance after pending payments.',409);
    const [result]=await db.execute('INSERT INTO payments(bill_id,amount,method,reference,submission_key) VALUES (?,?,?,?,?)',[b.bill_id,(amount/100).toFixed(2),b.method,reference,b.submission_key]);
    await db.commit();res.status(201).json({id:result.insertId,message:'Payment submitted for landlord confirmation.'});
  }catch(e){await db.rollback();throw e;}finally{db.release();}
});
router.post('/payments/:id/review',owner,async(req,res)=>{
  const b=req.body || {};
  const note=typeof b.review_note==='string'?b.review_note.trim():'';
  if(!['Paid','Rejected'].includes(b.status) || note.length>500 || (b.status==='Rejected' && !note)) fail('Choose confirm or reject. Include a reason for rejection.');
  const db=await pool.getConnection();
  try {
    await db.beginTransaction();
    const [target]=await db.execute('SELECT p.bill_id FROM payments p JOIN bills b ON b.id=p.bill_id JOIN room_assignments a ON a.id=b.assignment_id JOIN rooms r ON r.id=a.room_id WHERE p.id=? AND r.landlord_id=?',[req.params.id,req.user.id]);
    if(!target.length) fail('Payment not found.',404);
    await db.execute('SELECT id FROM bills WHERE id=? FOR UPDATE',[target[0].bill_id]);
    const [payment]=await db.execute('SELECT status FROM payments WHERE id=? FOR UPDATE',[req.params.id]);
    if(payment[0].status!=='Pending') fail('This payment has already been reviewed.',409);
    await db.execute('UPDATE payments SET status=?,review_note=?,reviewed_at=CURRENT_TIMESTAMP WHERE id=?',[b.status,note,req.params.id]);
    await db.commit();res.json({message:b.status==='Paid'?'Payment confirmed. Bill balance updated.':'Payment rejected. The tenant can submit a corrected payment.'});
  }catch(e){await db.rollback();throw e;}finally{db.release();}
});
router.use((error,_req,res,_next)=>{
  if(error.status)return res.status(error.status).json({message:error.message});
  if(error.code==='ER_DUP_ENTRY')return res.status(409).json({message:'This bill or payment submission already exists.'});
  console.error('Finance API:',error.code || error.message);
  res.status(500).json({message:'Unable to load or save financial records. Please try again.'});
});
module.exports=router;
