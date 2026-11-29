import { useEffect, useState } from 'react';
import { CalendarDays, CheckCircle2, CircleAlert, CreditCard, Receipt, Wallet } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../services/api';
import { errorMessage, pesos } from '../services/records';
import { EmptySection, MetricCard, PageHeader, SectionCard } from './AppUI';
import { Field, Notice, buttonClass, secondaryClass, inputClass } from './RecordForm';
import StatusBadge from './StatusBadge';

const emptyBill = { assignment_id:'', title:'Monthly rent', billing_period:'', amount:'', due_date:'' };
const emptyPayment = () => ({ bill_id:'', amount:'', method:'Cash', reference:'', submission_key:crypto.randomUUID() });

export default function FinancePage({ mode }) {
  const {user}=useAuth();
  const owner=user.role==='landlord';
  const isBills=mode==='bills';
  const [data,setData]=useState(null);
  const [tenants,setTenants]=useState([]);
  const [assignment,setAssignment]=useState(null);
  const [form,setForm]=useState(emptyBill);
  const [payment,setPayment]=useState(emptyPayment);
  const [review,setReview]=useState(null);
  const [filter,setFilter]=useState('All');
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [message,setMessage]=useState('');
  const [attempt,setAttempt]=useState(0);

  useEffect(()=>{
    let active=true;
    Promise.all([api.get('/finance'),owner?api.get('/tenants'):api.get('/tenancy')])
      .then(([finance,people])=>{if(active){setData(finance.data);setTenants(people?.data.tenants || []);setAssignment(people?.data.assignment || null);}})
      .catch(e=>{if(active)setError(errorMessage(e));})
      .finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[owner,attempt]);

  async function submit(path,body,reset) {
    setBusy(true);setError('');setMessage('');
    try {
      const {data:result}=await api.post(path,body);
      reset();setMessage(result.message);
      setData((await api.get('/finance')).data);
    }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  }
  const summary=data?.summary;
  const records=(isBills?data?.bills:data?.payments) || [];
  const visible=records.filter(row=>filter==='All'||row.status===filter);
  const selectedBill=data?.bills.find(b=>String(b.id)===payment.bill_id);
  const openBills=data?.bills.filter(b=>b.available>0) || [];
  return <div className="space-y-6">
    <PageHeader eyebrow="Finances" title={isBills?'Bills & balances':'Payments'} description={isBills?'Track charges, upcoming due dates, and confirmed payments.':'Review payment submissions and keep a clear transaction history.'}/>
    <Notice error={error} message={message}/>
    <button type="button" className={secondaryClass} disabled={loading||busy} onClick={()=>{setError('');setLoading(true);setFilter('All');setAttempt(n=>n+1);}}>Refresh records</button>
    {!isBills&&<SectionCard title="Payment methods" description={owner?'Tenants can record payments using these methods. Confirm each submission after receiving the money.':'Choose how you will pay your landlord. These options remain available even before a bill is issued.'}>
      <div className="grid gap-3 sm:grid-cols-3">{['Cash','GCash','Bank Transfer'].map(method=><button type="button" key={method} disabled={owner||busy} aria-pressed={!owner&&payment.method===method} onClick={()=>setPayment({...payment,method})} className={`rounded-xl border p-5 text-left transition focus-visible:outline-2 focus-visible:outline-brand-600 ${!owner&&payment.method===method?'border-brand-600 bg-brand-50 text-brand-900':'border-slate-200 bg-white text-slate-700'}`}><CreditCard size={22} aria-hidden="true"/><span className="mt-3 block font-semibold">{method}</span><span className="mt-1 block text-xs">{method==='Cash'?'Hand payment to your landlord':'Use the account details supplied by your landlord'}</span></button>)}</div>
    </SectionCard>}
    {loading?<p role="status">Loading financial records…</p>:!data?<button className={secondaryClass} onClick={()=>{setError('');setLoading(true);setAttempt(n=>n+1);}}>Try again</button>:<>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isBills?<>
          <MetricCard label="Current bill" value={summary.current_bill?pesos(summary.current_bill.balance):'None'} icon={Receipt} hint={summary.current_bill?`${summary.current_bill.title} · ${summary.current_bill.full_name}`:'No unpaid bills'}/>
          <MetricCard label="Outstanding balance" value={pesos(summary.outstanding)} icon={Wallet} hint="Includes payments awaiting confirmation"/>
          <MetricCard label="Next due date" value={summary.next_due || 'None'} icon={CalendarDays} hint="Earliest unpaid bill, including overdue bills"/>
          <MetricCard label="Paid bills" value={summary.paid_bills} icon={CheckCircle2} hint="Fully covered by confirmed payments"/>
        </>:<>
          <MetricCard label={owner?'Payments collected':'Total paid'} value={pesos(summary.collected)} icon={Wallet} hint="Confirmed payments only"/>
          <MetricCard label="Pending confirmation" value={pesos(summary.pending)} icon={CreditCard} hint="Awaiting landlord review"/>
          <MetricCard label="Outstanding balance" value={pesos(summary.outstanding)} icon={Receipt} hint="Remaining on all bills"/>
          <MetricCard label="Confirmed transactions" value={data.payments.filter(p=>p.status==='Paid').length} icon={CheckCircle2} hint="All time"/>
        </>}
      </div>
      {(summary.overdue>0||summary.due_soon>0)&&<div role="status" className={`flex gap-3 rounded-xl border p-4 text-sm ${summary.overdue?'border-red-200 bg-red-50 text-red-800':'border-amber-200 bg-amber-50 text-amber-800'}`}><CircleAlert size={20} className="shrink-0" aria-hidden="true"/><p>{summary.overdue} overdue bill(s). {summary.due_soon} bill(s) due within seven days. Pending payments do not clear a bill until confirmed.</p></div>}
      {isBills&&!owner&&assignment&&<SectionCard title="Your agreed room rent" description="Your room agreement is shown here even before your landlord issues a bill."><div className="flex flex-wrap justify-between gap-4"><div><p className="font-semibold">{assignment.name} · Room {assignment.room_number}</p><p className="mt-2 text-sm text-slate-500">Move-in date: {assignment.move_in_date}</p></div><p className="text-2xl font-bold text-brand-800">{pesos(assignment.agreed_rent)}<span className="text-sm font-normal"> / month</span></p></div>{!data.bills.length&&<p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Your landlord has not issued a bill yet. Your rent agreement does not set a payment due date. Ask your landlord to create your bill.</p>}</SectionCard>}
      {isBills&&owner&&<SectionCard title="Create a bill" description="Choose a current tenant and enter the charge. Rent is suggested from their agreement.">
        <form onSubmit={e=>{e.preventDefault();submit('/finance/bills',form,()=>setForm(emptyBill));}}><fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">Tenant<select required className={inputClass} value={form.assignment_id} onChange={e=>{const t=tenants.find(t=>String(t.id)===e.target.value);setForm({...form,assignment_id:e.target.value,amount:t?.agreed_rent??''});}}><option value="">Choose a tenant</option>{tenants.map(t=><option key={t.id} value={t.id}>{t.full_name} · Room {t.room_number}</option>)}</select></label>
          <Field label="Bill title" required maxLength={150} value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/>
          <Field label="Billing month" type="month" required value={form.billing_period} onChange={e=>setForm({...form,billing_period:e.target.value})}/>
          <Field label="Amount (PHP)" type="number" required min="0.01" step="0.01" max="99999999.99" value={form.amount} onChange={e=>setForm({...form,amount:e.target.value})}/>
          <Field label="Due date" type="date" required value={form.due_date} onChange={e=>setForm({...form,due_date:e.target.value})}/>
          <div className="flex items-end"><button className={buttonClass} disabled={!tenants.length||busy}>{busy?'Saving…':'Create bill'}</button></div>
        </fieldset></form>{!tenants.length&&<p className="mt-3 text-sm text-slate-500">Assign a tenant to a room before creating a bill.</p>}
      </SectionCard>}
      {!isBills&&!owner&&<SectionCard title="Submit a payment" description="Pay using the details provided by your landlord, then record it here. This form does not transfer money.">
        {!openBills.length&&<p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{!data.bills.length?'Your landlord has not issued a bill yet. You can choose a payment method now, but need an issued bill before submitting payment.':'All bills are paid or covered by pending submissions. Wait for confirmation before submitting another payment.'}</p>}<form onSubmit={e=>{e.preventDefault();if(openBills.length)submit('/finance/payments',payment,()=>setPayment(emptyPayment()));}}><fieldset disabled={busy||!openBills.length} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">Bill<select required className={inputClass} value={payment.bill_id} onChange={e=>{const b=openBills.find(b=>String(b.id)===e.target.value);setPayment({...payment,bill_id:e.target.value,amount:b?.available??'',submission_key:crypto.randomUUID()});}}><option value="">Choose a bill</option>{openBills.map(b=><option key={b.id} value={b.id}>#{b.id} · {b.title} · {b.billing_period} · {pesos(b.available)}</option>)}</select></label>
          <label className="text-sm font-medium">Payment method<select className={inputClass} value={payment.method} onChange={e=>setPayment({...payment,method:e.target.value})}>{['Cash','GCash','Bank Transfer'].map(m=><option key={m}>{m}</option>)}</select></label>
          <Field label="Amount (PHP)" required type="number" min="0.01" step="0.01" max={selectedBill?.available || '99999999.99'} value={payment.amount} onChange={e=>setPayment({...payment,amount:e.target.value})}/>
          <Field label={payment.method==='Cash'?'Receipt or note (optional)':'Transaction reference'} required={payment.method!=='Cash'} maxLength={150} value={payment.reference} onChange={e=>setPayment({...payment,reference:e.target.value})}/>
          <p className="text-sm text-slate-500 sm:col-span-2">For cash, submit after handing it to the landlord. Partial payments are allowed. Every submission needs landlord confirmation.</p>
          <button className={buttonClass}>{busy?'Submitting…':'Submit for confirmation'}</button>
        </fieldset></form>
      </SectionCard>}
      <SectionCard title={isBills?'Billing history':'Transaction history'} action={<label className="text-sm text-slate-600">Status<select className={inputClass} value={filter} onChange={e=>setFilter(e.target.value)}>{(isBills?['All','Unpaid','Due soon','Overdue','Partial','Paid']:['All','Pending','Paid','Rejected']).map(s=><option key={s}>{s}</option>)}</select></label>}>
        {!visible.length?<EmptySection icon={isBills?Receipt:CreditCard} title={records.length?'No matching records':isBills?'No bills issued yet':'No payments submitted yet'} description={records.length?'Try another status filter.':isBills?owner?'Use Create a bill above to assign a charge and due date to a tenant.':'Your issued bills will appear here when your landlord creates them.':'Submitted payments will appear here with their confirmation status.'}/>:<div className="grid gap-4 lg:grid-cols-2">{visible.map(row=><article key={row.id} className="rounded-xl border border-slate-200 p-5 transition hover:border-brand-300 hover:shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{isBills?'Bill':'Payment'} #{row.id}</p><h3 className="mt-1 font-semibold text-slate-900">{row.title}</h3><p className="mt-1 text-sm text-slate-500">{owner?`${row.full_name} · `:''}Room {row.room_number} · {row.billing_period}</p></div><StatusBadge status={row.status}/></div>
          <p className="mt-4 text-2xl font-bold text-slate-900">{pesos(row.amount)}</p>
          {isBills?<><dl className="mt-3 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Remaining</dt><dd className="font-semibold">{pesos(row.balance)}</dd></div><div><dt className="text-slate-500">Due date</dt><dd>{row.due_date}</dd></div><div><dt className="text-slate-500">Confirmed</dt><dd>{pesos(row.paid)}</dd></div><div><dt className="text-slate-500">Pending</dt><dd>{pesos(row.pending)}</dd></div></dl><progress className="mt-4 h-2 w-full accent-teal-600" aria-label={`Bill ${row.id} paid amount`} value={Number(row.paid)} max={Number(row.amount)}/></>:<><p className="mt-2 text-sm text-slate-600">{row.method} · {new Date(row.created_at).toLocaleString()}</p><p className="mt-2 break-all text-sm text-slate-500">Reference: {row.reference || 'Not provided'}</p>{Boolean(row.bill_overdue)&&<p className="mt-2 text-sm font-medium text-red-700">Related bill is overdue · {row.due_date}</p>}{row.review_note&&<p className="mt-3 break-words rounded-lg bg-slate-50 p-3 text-sm">Review note: {row.review_note}</p>}{owner&&row.status==='Pending'&&<button className={`${secondaryClass} mt-4`} disabled={busy} onClick={()=>setReview({id:row.id,status:'Paid',review_note:''})}>Review payment #{row.id}</button>}</>}
        </article>)}</div>}
      </SectionCard>
      {review&&<SectionCard title={`Review payment #${review.id}`} description="Confirm only after checking that you received the money."><form onSubmit={e=>{e.preventDefault();submit(`/finance/payments/${review.id}/review`,review,()=>setReview(null));}}><fieldset disabled={busy} className="space-y-4"><label className="block text-sm font-medium">Decision<select className={inputClass} value={review.status} onChange={e=>setReview({...review,status:e.target.value})}><option value="Paid">Confirm received</option><option value="Rejected">Reject submission</option></select></label><Field label="Review note (required for rejection)" maxLength={500} required={review.status==='Rejected'} value={review.review_note} onChange={e=>setReview({...review,review_note:e.target.value})}/><div className="flex gap-3"><button className={buttonClass}>Save decision</button><button type="button" className={secondaryClass} onClick={()=>setReview(null)}>Cancel</button></div></fieldset></form></SectionCard>}
    </>}
  </div>;
}
