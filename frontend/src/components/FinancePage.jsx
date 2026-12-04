import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Banknote, CalendarDays, CheckCircle2, CircleAlert, CreditCard, DoorOpen, Landmark, Receipt, RefreshCw, Smartphone, Wallet } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../services/api';
import { errorMessage, pesos } from '../services/records';
import { EmptySection, PageBanner } from './AppUI';
import { Field, Notice, buttonClass, secondaryClass, inputClass } from './RecordForm';
import StatusBadge from './StatusBadge';
import PaymentReceipt from './PaymentReceipt';
import UtilityBills from './UtilityBills';

const emptyBill = () => {
  const today = new Date();
  return { assignment_id: '', title: 'Monthly rent', billing_period: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`, amount: '', due_date: '' };
};
const emptyPayment = () => ({ bill_id: '', amount: null, method: 'Cash', reference: '', submission_key: crypto.randomUUID() });
const emptyPaymentDetails = () => ({ gcash_name: '', gcash_number: '', bank_name: '', bank_account_name: '', bank_account_number: '' });
const methods = [
  { name: 'Cash', icon: Banknote, description: 'Hand payment to your landlord.', card: 'border-[#b9e2d1] bg-gradient-to-br from-[#e6f6ee] to-[#f5fbf7] text-[#194b3c]', iconStyle: 'bg-[#ccebdc] text-[#176348]' },
  { name: 'GCash', icon: Smartphone, description: 'Use the details your landlord provides.', card: 'border-[#bddcf0] bg-gradient-to-br from-[#e5f3fb] to-[#f5fafe] text-[#194b6c]', iconStyle: 'bg-[#d0e8f8] text-[#23658d]' },
  { name: 'Bank Transfer', icon: Landmark, description: 'Use the account details your landlord provides.', card: 'border-[#cbd7e9] bg-gradient-to-br from-[#e9eef8] to-[#f6f8fc] text-[#2b4668]', iconStyle: 'bg-[#d9e3f2] text-[#3c5b83]' },
];
const tabIcons = { bills: Receipt, pay: Wallet, records: CreditCard, verify: CheckCircle2, methods: Landmark };

export default function FinancePage() {
  const { user } = useAuth();
  const owner = user.role === 'landlord';
  const [searchParams] = useSearchParams();
  const tabs = owner
    ? [{ id: 'bills', label: 'Bills' }, { id: 'records', label: 'Payment records' }, { id: 'verify', label: 'Payment verification' }, { id: 'methods', label: 'Payment methods' }]
    : [{ id: 'bills', label: 'Bills' }, { id: 'pay', label: 'Make a payment' }, { id: 'records', label: 'Payment records' }];
  const requestedTab = searchParams.get('tab');
  const tab = tabs.some(item => item.id === requestedTab) ? requestedTab : 'bills';
  const [data, setData] = useState(null);
  const [tenants, setTenants] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [billForm, setBillForm] = useState(emptyBill);
  const [payment, setPayment] = useState(emptyPayment);
  const [methodDetails, setMethodDetails] = useState(emptyPaymentDetails);
  const [review, setReview] = useState(null);
  const [receipt, setReceipt] = useState(null);
  const [billFilter, setBillFilter] = useState('All');
  const [paymentFilter, setPaymentFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/finance'), owner ? api.get('/tenants') : api.get('/tenancy')])
      .then(([finance, people]) => {
        if (active) { setData(finance.data); setMethodDetails(finance.data.payment_details || emptyPaymentDetails()); setTenants(people.data.tenants || []); setAssignment(people.data.assignment || null); }
      })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [owner, attempt]);

  async function submit(path, body, reset) {
    setBusy(true); setError(''); setMessage('');
    try {
      const { data: result } = await api.post(path, body);
      reset();
      setData((await api.get('/finance')).data);
      setMessage(result.message);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function saveMethodDetails(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const { data: result } = await api.put('/finance/payment-details', methodDetails);
      setData(current => ({ ...current, payment_details: result.payment_details }));
      setMethodDetails(result.payment_details);
      setMessage(result.message);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  const summary = data?.summary;
  const openBills = data?.bills.filter(bill => Number(bill.available) > 0) || [];
  const chosenBill = openBills.find(bill => String(bill.id) === payment.bill_id);
  const selectedBill = chosenBill || openBills.find(bill => bill.id === summary?.current_bill?.id)
    || [...openBills].sort((a, b) => a.due_date.localeCompare(b.due_date) || a.id - b.id)[0];
  const paymentAmount = payment.bill_id && !chosenBill
    ? String(selectedBill?.available ?? '')
    : String(payment.amount ?? selectedBill?.available ?? '');
  const pendingPayments = data?.payments.filter(item => item.status === 'Pending') || [];
  const billTitle = billForm.title.trim();
  const duplicateBill = Boolean(billForm.assignment_id && billForm.billing_period && billTitle && data?.bills.some(bill =>
    String(bill.assignment_id) === billForm.assignment_id && bill.billing_period === billForm.billing_period && bill.title.toLowerCase() === billTitle.toLowerCase()
  ));
  const billTenant = tenants.find(tenant => String(tenant.id) === billForm.assignment_id);
  const billMonth = billForm.billing_period
    ? new Date(`${billForm.billing_period}-01T00:00:00`).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })
    : 'Not set';
  const billDueDate = billForm.due_date
    ? new Date(`${billForm.due_date}T00:00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Not set';

  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <PageBanner eyebrow="Finances" title="Billing & Payments" description={owner ? 'Manage bills, review payments, and keep your records in one place.' : 'See your bills, record a payment, and check its status.'} action={<button type="button" className="bb-refresh-button" disabled={loading || busy} onClick={() => { setError(''); setLoading(true); setAttempt(value => value + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh records</button>} />
    <Notice error={error} message={message} />
    <nav aria-label="Billing sections" className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_24px_rgba(11,37,69,0.06)]">{tabs.map(item => { const Icon = tabIcons[item.id]; return <Link key={item.id} to={`/billing?tab=${item.id}`} aria-current={tab === item.id ? 'page' : undefined} className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${tab === item.id ? 'bg-[#0b625e] text-white shadow-[0_5px_14px_rgba(8,123,114,0.22)]' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'}`}><Icon size={17} aria-hidden="true" />{item.label}{item.id === 'verify' && pendingPayments.length > 0 && <span className={`ml-1 rounded-full px-2 py-0.5 text-xs ${tab === item.id ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}`}>{pendingPayments.length}</span>}</Link>; })}</nav>
    {loading ? <p role="status" className="text-sm text-slate-600">Loading financial records…</p> : !data ? <button type="button" className={secondaryClass} onClick={() => { setError(''); setLoading(true); setAttempt(value => value + 1); }}>Try again</button> : <>
      <section aria-label="Billing overview"><div className="mb-4"><h2 className="text-lg font-bold text-[#0b2545]">At a glance</h2><p className="mt-1 text-sm text-slate-600">{owner ? 'Your property’s latest billing and payment totals.' : 'Your current bill and payment totals.'}</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {owner ? <>
          <FinanceMetric label="Outstanding balance" value={pesos(summary.outstanding)} hint="Across all issued bills" icon={Wallet} tone="navy" />
          <FinanceMetric label="Payments collected" value={pesos(summary.collected)} hint="Confirmed payments only" icon={CheckCircle2} tone="teal" />
          <FinanceMetric label="Pending verification" value={pendingPayments.length} hint="Submissions to review" icon={CreditCard} tone="mint" />
          <FinanceMetric label="Unpaid bills" value={summary.unpaid_bills} hint={`${summary.overdue} overdue · ${summary.due_soon} due soon`} icon={Receipt} tone="sky" />
        </> : <>
          <FinanceMetric label="Current bill" value={summary.current_bill ? pesos(summary.current_bill.balance) : 'None'} hint={summary.current_bill?.title || 'No unpaid bills'} icon={Receipt} tone="navy" />
          <FinanceMetric label="Outstanding balance" value={pesos(summary.outstanding)} hint="Confirmed payments deducted" icon={Wallet} tone="teal" />
          <FinanceMetric label="Next due date" value={summary.next_due || 'None'} hint="Earliest unpaid bill" icon={CalendarDays} tone="mint" />
          <FinanceMetric label="Paid bills" value={summary.paid_bills} hint="Fully covered by confirmed payments" icon={CheckCircle2} tone="sky" />
        </>}
      </div></section>
      {(summary.overdue > 0 || summary.due_soon > 0) && <div role="status" className={`flex gap-3 rounded-xl border p-4 text-sm ${summary.overdue ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}><CircleAlert size={20} className="shrink-0" aria-hidden="true" /><p>{summary.overdue} overdue bill(s). {summary.due_soon} bill(s) due within seven days. Pending payments do not clear a bill until confirmed.</p></div>}
      {tab === 'bills' && <>
        {owner ? <section className="overflow-hidden rounded-[24px] border border-slate-200 bg-white shadow-[0_12px_30px_rgba(11,37,69,0.08)]" aria-labelledby="create-bill-title">
          <div className="flex items-center gap-4 border-b border-slate-100 bg-gradient-to-r from-white to-[#edf8f5] px-5 py-5 sm:px-7">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-800"><Receipt size={23} aria-hidden="true" /></span>
            <div><h2 id="create-bill-title" className="text-lg font-bold text-[#0b2545]">Create a bill</h2><p className="mt-0.5 text-sm text-slate-600">Add the charge and due date for your tenant.</p></div>
          </div>
          <form onSubmit={event => { event.preventDefault(); if (!duplicateBill) submit('/finance/bills', { ...billForm, title: billTitle }, () => setBillForm(emptyBill())); }}>
            <fieldset disabled={busy} className="grid lg:grid-cols-[minmax(0,1fr)_350px]">
              <div className="space-y-5 p-5 sm:p-7">
                <Field label="Bill title" required maxLength={150} value={billForm.title} onChange={event => setBillForm({ ...billForm, title: event.target.value })} />
                <div className="grid gap-5 sm:grid-cols-2">
                  <label className="text-sm font-medium text-slate-700">Tenant<select required className={inputClass} value={billForm.assignment_id} onChange={event => { const tenant = tenants.find(item => String(item.id) === event.target.value); setBillForm({ ...billForm, assignment_id: event.target.value, amount: tenant?.agreed_rent ?? '' }); }}><option value="">Choose a tenant</option>{tenants.map(tenant => <option key={tenant.id} value={tenant.id}>{tenant.full_name} · Room {tenant.room_number}</option>)}</select></label>
                  <Field label="Billing month" type="month" required value={billForm.billing_period} onChange={event => setBillForm({ ...billForm, billing_period: event.target.value })} />
                  <div><Field label="Amount (PHP)" type="number" required min="0.01" step="0.01" max="99999999.99" value={billForm.amount} onChange={event => setBillForm({ ...billForm, amount: event.target.value })} /><p className="mt-1 text-xs text-slate-500">Filled from the agreed rent. You can change it.</p></div>
                  <Field label="Due date" type="date" required value={billForm.due_date} onChange={event => setBillForm({ ...billForm, due_date: event.target.value })} />
                </div>
                {duplicateBill && <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">This tenant already has a bill with this title for the selected month.</p>}
                {!tenants.length && <p className="text-sm text-slate-600">Assign a tenant to a room before creating a bill.</p>}
              </div>
              <div className="flex flex-col border-t border-brand-100 bg-gradient-to-br from-[#e1f4ee] via-[#edf9f5] to-[#f4faf8] p-5 sm:p-7 lg:border-l lg:border-t-0" aria-label="Bill preview">
                <p className="text-xs font-bold uppercase tracking-[0.15em] text-brand-700">Bill preview</p>
                <p className="mt-4 break-words text-xl font-bold text-[#0b2545]">{billTitle || 'Bill title'}</p>
                <div className="mt-5 flex items-center gap-3 rounded-xl border border-white bg-white/80 p-3 shadow-sm">
                  {billTenant?.photo ? <img src={billTenant.photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" /> : <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">{billTenant?.full_name?.charAt(0) || 'T'}</span>}
                  <div className="min-w-0"><p className="truncate text-sm font-semibold text-slate-900">{billTenant?.full_name || 'Choose a tenant'}</p><p className="text-xs text-slate-500">{billTenant ? `Room ${billTenant.room_number}` : 'Room will appear here'}</p></div>
                </div>
                <div className="mt-6 border-t border-brand-100 pt-5"><p className="text-xs font-semibold uppercase tracking-wide text-brand-800">Amount due</p><p className="mt-1 break-words text-3xl font-bold tracking-tight text-[#0b2545]">{Number(billForm.amount) > 0 ? pesos(billForm.amount) : '—'}</p></div>
                <dl className="mt-5 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-600">Billing month</dt><dd className="mt-1 font-semibold text-[#0b2545]">{billMonth}</dd></div><div><dt className="text-slate-600">Due date</dt><dd className="mt-1 font-semibold text-[#0b2545]">{billDueDate}</dd></div></dl>
                <div className="mt-7 lg:mt-auto lg:pt-7"><button className={`${buttonClass} inline-flex min-h-12 w-full items-center justify-center gap-2`} disabled={!tenants.length || busy || duplicateBill}><Receipt size={17} aria-hidden="true" />{busy ? 'Saving…' : 'Create bill'}</button><p className="mt-3 text-center text-xs text-slate-600">The tenant will see this bill after you create it.</p></div>
              </div>
            </fieldset>
          </form>
        </section> : assignment && <FinancePanel icon={DoorOpen} title="Your agreed room rent" description="Your room agreement is shown here even before your landlord issues a bill."><div className="flex flex-col gap-5 rounded-2xl border border-brand-100 bg-gradient-to-r from-[#edf9f5] to-white p-4 sm:flex-row sm:items-center sm:p-5"><div className="flex min-w-0 flex-1 items-center gap-4"><div className="relative shrink-0">{assignment.photo ? <img src={assignment.photo} alt={`Room ${assignment.room_number}`} className="h-20 w-24 rounded-xl object-cover shadow-sm sm:h-24 sm:w-28" /> : <span className="grid h-20 w-24 place-items-center rounded-xl bg-brand-100 text-brand-800 sm:h-24 sm:w-28"><DoorOpen size={30} aria-hidden="true" /></span>}{user.photo ? <img src={user.photo} alt={`${user.full_name}'s profile`} className="absolute -bottom-2 -right-2 h-10 w-10 rounded-full border-[3px] border-white object-cover shadow-sm" /> : <span className="absolute -bottom-2 -right-2 grid h-10 w-10 place-items-center rounded-full border-[3px] border-white bg-brand-700 text-sm font-bold text-white shadow-sm" aria-label={`${user.full_name} has no profile photo`}>{user.full_name.trim().charAt(0).toUpperCase()}</span>}</div><div className="min-w-0"><p className="break-words text-base font-bold text-[#0b2545]">{user.full_name}</p><p className="mt-1 break-words text-sm font-semibold text-brand-800">{assignment.name || 'Boarding house'} · Room {assignment.room_number}</p><p className="mt-2 flex items-center gap-1.5 text-xs text-slate-600"><CalendarDays size={14} aria-hidden="true" />Moved in {assignment.move_in_date}</p></div></div><div className="border-t border-brand-100 pt-4 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0"><p className="text-xs font-semibold uppercase tracking-wide text-brand-800">Agreed monthly rent</p><p className="mt-1 whitespace-nowrap text-2xl font-bold text-[#0b4350]">{pesos(assignment.agreed_rent)}<span className="text-sm font-normal text-slate-600"> / month</span></p></div></div>{!data.bills.length && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Your landlord has not issued a bill yet. Your rent agreement does not set a payment due date. Ask your landlord to create your bill.</p>}</FinancePanel>}
        {owner && <UtilityBills tenants={tenants} bills={data.bills} busy={busy} onCreate={(body, reset) => submit('/finance/utility-bills', body, reset)} />}
        <FinancePanel icon={Receipt} title="Bills" description="Charges, due dates, and confirmed balances." action={<Filter value={billFilter} onChange={setBillFilter} options={['All', 'Unpaid', 'Due soon', 'Overdue', 'Partial', 'Paid']} />}>
          {!data.bills.filter(row => billFilter === 'All' || row.status === billFilter).length ? <EmptySection icon={Receipt} title={data.bills.length ? 'No matching bills' : 'No bills issued yet'} description={data.bills.length ? 'Try another status filter.' : owner ? 'Use Create a bill above to assign a charge and due date to a tenant.' : 'Your issued bills will appear here when your landlord creates them.'} /> : <div className="grid gap-4 lg:grid-cols-2">{data.bills.filter(row => billFilter === 'All' || row.status === billFilter).map(row => <BillCard key={row.id} row={row} owner={owner} />)}</div>}
        </FinancePanel>
      </>}
      {tab === 'pay' && !owner && <FinancePanel icon={Wallet} title="Make a payment" description="Pay your landlord first, then record the payment for confirmation.">
        {!openBills.length && <p className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">{!data.bills.length ? 'No bill has been issued yet. You can view the payment options below, but you need a bill before recording a payment.' : pendingPayments.length ? 'There is nothing to pay right now. Wait for your landlord to confirm your pending payment.' : 'Your bills are paid. There is nothing to pay right now.'}</p>}
        <form onSubmit={event => { event.preventDefault(); if (selectedBill) submit('/finance/payments', { ...payment, bill_id: selectedBill.id, amount: paymentAmount }, () => setPayment(emptyPayment())); }} className="space-y-5">
          <fieldset disabled={busy || !openBills.length} className="grid gap-4 sm:grid-cols-2">
            {openBills.length === 1 ? <div className="rounded-xl border border-brand-100 bg-gradient-to-r from-[#e5f5ee] to-[#f4faf7] p-4 sm:col-span-2"><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Bill to pay</p><p className="mt-1 font-semibold text-slate-900">{openBills[0].title} · Room {openBills[0].room_number}</p><p className="mt-1 text-sm text-slate-600">Due {openBills[0].due_date} · {pesos(openBills[0].available)} remaining</p></div> : openBills.length > 1 && <label className="text-sm font-medium text-slate-700 sm:col-span-2">Bill to pay<select required className={inputClass} value={String(selectedBill?.id || '')} onChange={event => { const bill = openBills.find(item => String(item.id) === event.target.value); setPayment({ ...payment, bill_id: event.target.value, amount: bill?.available ?? '', submission_key: crypto.randomUUID() }); }}>{openBills.map(bill => <option key={bill.id} value={bill.id}>{bill.title} · Room {bill.room_number} · {pesos(bill.available)} remaining</option>)}</select></label>}
            {openBills.length > 0 && <div className="sm:col-span-2"><Field label="Amount paid (PHP)" required type="number" min="0.01" step="0.01" max={selectedBill?.available || '99999999.99'} value={paymentAmount} onChange={event => setPayment({ ...payment, amount: event.target.value })} /><p className="mt-1 text-xs text-slate-500">You can enter a smaller amount if you made a partial payment.</p></div>}
          </fieldset>
          <TenantPaymentMethods selected={payment.method} onSelect={method => setPayment(current => ({ ...current, method, reference: '' }))} busy={busy} />
          {payment.method !== 'Cash' && <PaymentDestination method={payment.method} details={selectedBill || data.payment_details} />}
          <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-700">{payment.method === 'Cash' ? 'Give the cash to your landlord before recording it here.' : payment.method === 'GCash' ? 'Send the money using the GCash details from your landlord, then enter the reference number.' : 'Transfer the money using the bank details from your landlord, then enter the reference number.'} BoardBuddy does not send money.</p>
          <fieldset disabled={busy || !openBills.length} className="space-y-4">
            {payment.method !== 'Cash' && <Field label="Transaction reference number" required maxLength={150} value={payment.reference} onChange={event => setPayment({ ...payment, reference: event.target.value })} />}
            <button disabled={!openBills.length || busy} className={`${buttonClass} min-h-11 w-full sm:w-auto`}>{busy ? 'Sending…' : 'Send payment for confirmation'}</button>
          </fieldset>
        </form>
      </FinancePanel>}
      {tab === 'records' && <FinancePanel icon={CreditCard} title="Payment records" description="Submitted payments and their current status." action={<Filter value={paymentFilter} onChange={setPaymentFilter} options={['All', 'Pending', 'Paid', 'Rejected']} />}>
        {!data.payments.filter(row => paymentFilter === 'All' || row.status === paymentFilter).length ? <EmptySection icon={CreditCard} title={data.payments.length ? 'No matching payments' : 'No payments submitted yet'} description={data.payments.length ? 'Try another status filter.' : 'Submitted payments will appear here with their confirmation status.'} /> : <div className="grid gap-4 lg:grid-cols-2">{data.payments.filter(row => paymentFilter === 'All' || row.status === paymentFilter).map(row => <PaymentCard key={row.id} row={row} owner={owner} onReceipt={!owner && row.status === 'Paid' ? () => setReceipt(row) : undefined} />)}</div>}
      </FinancePanel>}
      {tab === 'verify' && owner && <>
        <FinancePanel icon={CheckCircle2} title="Payment verification" description="Confirm a submission only after checking that you received the money.">
          {!pendingPayments.length ? <EmptySection icon={CheckCircle2} title="Nothing to review" description="New tenant payment submissions will appear here." /> : <div className="grid gap-4 lg:grid-cols-2">{pendingPayments.map(row => <PaymentCard key={row.id} row={row} owner onReview={() => setReview({ id: row.id, status: 'Paid', review_note: '' })} busy={busy} />)}</div>}
        </FinancePanel>
        {review && <FinancePanel icon={CheckCircle2} title={`Review payment #${review.id}`} description="Confirm only after checking that you received the money."><form onSubmit={event => { event.preventDefault(); submit(`/finance/payments/${review.id}/review`, review, () => setReview(null)); }}><fieldset disabled={busy} className="space-y-4"><label className="block text-sm font-medium">Decision<select className={inputClass} value={review.status} onChange={event => setReview({ ...review, status: event.target.value })}><option value="Paid">Confirm received</option><option value="Rejected">Reject submission</option></select></label><Field label="Review note (required for rejection)" maxLength={500} required={review.status === 'Rejected'} value={review.review_note} onChange={event => setReview({ ...review, review_note: event.target.value })} /><div className="flex gap-3"><button className={buttonClass}>{busy ? 'Saving…' : 'Save decision'}</button><button type="button" className={secondaryClass} onClick={() => setReview(null)}>Cancel</button></div></fieldset></form></FinancePanel>}
      </>}
      {tab === 'methods' && owner && <PaymentMethodCards owner details={methodDetails} onChange={setMethodDetails} onSave={saveMethodDetails} busy={busy} />}
    </>}
    {receipt && <PaymentReceipt payment={receipt} onClose={() => setReceipt(null)} />}
  </div>;
}

function FinancePanel({ icon: Icon, title, description, action, children }) {
  return <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(11,37,69,0.06)]">
    <div className="h-1 bg-gradient-to-r from-brand-500 via-brand-700 to-[#0b2545]" />
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 bg-gradient-to-r from-white to-[#f3faf8] px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-800"><Icon size={20} aria-hidden="true" /></span><div><h2 className="text-lg font-bold text-[#0b2545]">{title}</h2>{description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}</div></div>
      {action}
    </div>
    <div className="p-5 sm:p-6">{children}</div>
  </section>;
}

function FinanceMetric({ label, value, hint, icon: Icon, tone }) {
  const styles = {
    navy: 'border-[#153853] bg-gradient-to-br from-[#102b45] to-[#183d57] text-white',
    teal: 'border-[#0b766b] bg-gradient-to-br from-[#0d766d] to-[#0b625e] text-white',
    mint: 'border-[#c5e8df] bg-gradient-to-br from-[#d9f3ea] to-[#f0faf6] text-[#174a50]',
    sky: 'border-[#d1e4ed] bg-gradient-to-br from-[#e2f1f6] to-[#f3f9fb] text-[#234a61]',
  };
  return <div className={`flex min-h-44 flex-col rounded-2xl border p-5 shadow-[0_10px_24px_rgba(11,37,69,0.08)] ${styles[tone]}`}><div className="flex items-start justify-between gap-3"><p className="text-sm font-semibold leading-5">{label}</p><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-white/20 shadow-sm"><Icon size={20} aria-hidden="true" /></span></div><p className="mt-5 break-words text-[clamp(1.45rem,2.4vw,1.9rem)] font-bold tracking-tight leading-tight">{value}</p><p className="mt-auto border-t border-current/15 pt-3 text-xs opacity-85">{hint}</p></div>;
}

function Filter({ value, onChange, options }) {
  return <label className="text-xs font-semibold uppercase tracking-wide text-slate-600">Filter by status<select className={`${inputClass} min-w-40 bg-white text-sm font-medium normal-case tracking-normal`} value={value} onChange={event => onChange(event.target.value)}>{options.map(option => <option key={option}>{option}</option>)}</select></label>;
}

function PaymentMethodCards({ owner = false, selected, onSelect, busy = false, details, onChange, onSave }) {
  return <FinancePanel icon={Landmark} title="Payment methods" description={owner ? 'Save your GCash and bank details so tenants know where to pay.' : 'Choose how you will pay your landlord. You can choose a method before a bill is issued.'}><div className="grid gap-4 sm:grid-cols-3">{methods.map(({ name, icon: Icon, description, card, iconStyle }) => {
    const active = !owner && selected === name;
    const Tag = owner ? 'div' : 'button';
    return <Tag
      key={name}
      {...(owner ? {} : { type: 'button', disabled: busy, 'aria-pressed': active, onClick: () => onSelect(name) })}
      className={`flex min-h-48 flex-col rounded-2xl border p-5 text-left shadow-sm ${card} ${owner ? '' : 'transition duration-200 hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:cursor-not-allowed disabled:opacity-70'} ${active ? 'ring-2 ring-brand-700 ring-offset-2' : ''}`}
    >
      <span className="flex w-full items-start justify-between gap-3">
        <span className={`inline-flex rounded-xl p-3 ${iconStyle}`}><Icon size={24} aria-hidden="true" /></span>
        {active && <span className="inline-flex items-center gap-1 rounded-full bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white"><CheckCircle2 size={14} aria-hidden="true" />Selected</span>}
      </span>
      <span className="mt-4 block text-lg font-bold">{name}</span>
      <span className="mt-1 block text-sm leading-5 opacity-85">{description}</span>
    </Tag>;
  })}</div>
    {owner && <form onSubmit={onSave} className="mt-6 grid gap-5 lg:grid-cols-2">
      <fieldset disabled={busy} className="space-y-4 rounded-2xl border border-sky-200 bg-sky-50/60 p-5"><legend className="sr-only">GCash details</legend><div className="flex items-center gap-2 text-lg font-bold text-[#0b2545]"><Smartphone size={20} aria-hidden="true" />GCash details</div><Field label="Account name" maxLength={100} autoComplete="off" value={details.gcash_name} onChange={event => onChange(current => ({ ...current, gcash_name: event.target.value }))} /><Field label="GCash mobile number" type="tel" inputMode="numeric" pattern="09[0-9]{9}" maxLength={11} placeholder="09XXXXXXXXX" value={details.gcash_number} onChange={event => onChange(current => ({ ...current, gcash_number: event.target.value }))} /><p className="text-xs text-slate-600">Leave both fields blank if you do not accept GCash.</p></fieldset>
      <fieldset disabled={busy} className="space-y-4 rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5"><legend className="sr-only">Bank transfer details</legend><div className="flex items-center gap-2 text-lg font-bold text-[#0b2545]"><Landmark size={20} aria-hidden="true" />Bank transfer details</div><Field label="Bank name" maxLength={100} value={details.bank_name} onChange={event => onChange(current => ({ ...current, bank_name: event.target.value }))} /><Field label="Account name" maxLength={100} value={details.bank_account_name} onChange={event => onChange(current => ({ ...current, bank_account_name: event.target.value }))} /><Field label="Account number" maxLength={50} value={details.bank_account_number} onChange={event => onChange(current => ({ ...current, bank_account_number: event.target.value }))} /><p className="text-xs text-slate-600">Leave all three fields blank if you do not accept bank transfers.</p></fieldset>
      <div className="lg:col-span-2"><button type="submit" disabled={busy} className={buttonClass}>{busy ? 'Saving…' : 'Save payment details'}</button><p className="mt-2 text-xs text-slate-600">Tenants with a room assignment will see your saved details before recording a payment.</p></div>
    </form>}
  </FinancePanel>;
}

function PaymentDestination({ method, details }) {
  const gcash = method === 'GCash';
  const ready = gcash ? details?.gcash_name && details?.gcash_number : details?.bank_name && details?.bank_account_name && details?.bank_account_number;
  return <div className={`rounded-xl border p-4 text-sm ${ready ? 'border-brand-200 bg-brand-50 text-[#0b2545]' : 'border-amber-200 bg-amber-50 text-amber-900'}`}>
    <p className="font-bold">{gcash ? 'Landlord’s GCash details' : 'Landlord’s bank details'}</p>
    {ready ? <dl className="mt-3 grid gap-2 sm:grid-cols-2">{!gcash && <div><dt className="text-xs text-slate-600">Bank</dt><dd className="font-semibold">{details.bank_name}</dd></div>}<div><dt className="text-xs text-slate-600">Account name</dt><dd className="font-semibold">{gcash ? details.gcash_name : details.bank_account_name}</dd></div><div><dt className="text-xs text-slate-600">{gcash ? 'Mobile number' : 'Account number'}</dt><dd className="font-semibold tabular-nums">{gcash ? details.gcash_number : details.bank_account_number}</dd></div></dl> : <p className="mt-1">Your landlord has not saved {gcash ? 'GCash' : 'bank transfer'} details yet. Ask them for the correct account before sending money.</p>}
  </div>;
}

function TenantPaymentMethods({ selected, onSelect, busy }) {
  return <fieldset disabled={busy} className="space-y-3"><legend className="text-sm font-semibold text-slate-900">How did you pay?</legend><div className="grid gap-3 sm:grid-cols-3">{methods.map(({ name, icon: Icon, card, iconStyle }) => <button key={name} type="button" aria-pressed={selected === name} onClick={() => onSelect(name)} className={`flex min-h-16 items-center gap-3 rounded-xl border px-4 py-3 text-left transition hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-60 ${card} ${selected === name ? 'ring-2 ring-brand-700 ring-offset-2' : ''}`}><span className={`rounded-lg p-2 ${iconStyle}`}><Icon size={19} aria-hidden="true" /></span><span className="flex-1 font-semibold">{name}</span>{selected === name && <CheckCircle2 size={18} aria-label="Selected" />}</button>)}</div></fieldset>;
}

function BillCard({ row, owner }) {
  const accent = row.status === 'Paid' ? 'bg-brand-600' : row.status === 'Overdue' ? 'bg-red-500' : row.status === 'Due soon' ? 'bg-amber-400' : 'bg-[#4a829e]';
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_22px_rgba(11,37,69,0.06)] transition-shadow hover:shadow-[0_12px_28px_rgba(11,37,69,0.10)]">
    <div className={`h-1 ${accent}`} />
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3">{row.tenant_photo ? <img src={row.tenant_photo} alt="" className="h-12 w-12 shrink-0 rounded-xl object-cover ring-2 ring-brand-100" /> : <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-100 font-bold text-brand-800">{row.full_name?.trim().charAt(0).toUpperCase() || 'T'}</span>}<div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Bill #{row.id} · {row.billing_period}</p><h3 className="mt-1 break-words text-lg font-bold text-[#0b2545]">{row.title}</h3><p className="mt-1 break-words text-sm text-slate-600">{owner ? `${row.full_name} · ` : ''}Room {row.room_number}</p></div></div><StatusBadge status={row.status} /></div>
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3 border-t border-slate-100 pt-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bill amount</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#0b2545]">{pesos(row.amount)}</p></div><div className="text-left sm:text-right"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Remaining</p><p className="mt-1 text-lg font-bold text-brand-800">{pesos(row.balance)}</p></div></div>
      <dl className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f5faf9] p-4 text-sm"><div><dt className="text-slate-500">Due date</dt><dd className="mt-1 font-semibold text-slate-800">{row.due_date}</dd></div><div><dt className="text-slate-500">Confirmed</dt><dd className="mt-1 font-semibold text-slate-800">{pesos(row.paid)}</dd></div><div><dt className="text-slate-500">Pending</dt><dd className="mt-1 font-semibold text-slate-800">{pesos(row.pending)}</dd></div></dl>
      <progress className="mt-4 h-2 w-full accent-teal-600" aria-label={`Bill ${row.id} paid amount`} value={Number(row.paid)} max={Number(row.amount)} />
    </div>
  </article>;
}

function PaymentCard({ row, owner, onReview, onReceipt, busy }) {
  const accent = row.status === 'Paid' ? 'bg-brand-600' : row.status === 'Rejected' ? 'bg-red-500' : 'bg-amber-400';
  const MethodIcon = row.method === 'GCash' ? Smartphone : row.method === 'Bank Transfer' ? Landmark : Banknote;
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_22px_rgba(11,37,69,0.06)] transition-shadow hover:shadow-[0_12px_28px_rgba(11,37,69,0.10)]">
    <div className={`h-1 ${accent}`} />
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Payment #{row.id} · {row.billing_period}</p><h3 className="mt-1 break-words text-lg font-bold text-[#0b2545]">{row.title}</h3><p className="mt-1 text-sm text-slate-600">{owner ? `${row.full_name} · ` : ''}Room {row.room_number}</p></div><StatusBadge status={row.status} /></div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Amount submitted</p><p className="mt-1 text-2xl font-bold tracking-tight text-[#0b2545]">{pesos(row.amount)}</p></div><span className="inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800"><MethodIcon size={17} aria-hidden="true" />{row.method}</span></div>
      <dl className="mt-4 grid gap-3 rounded-xl bg-[#f5faf9] p-4 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Submitted</dt><dd className="mt-1 font-medium text-slate-800">{new Date(row.created_at).toLocaleString('en-PH')}</dd></div><div><dt className="text-slate-500">Reference</dt><dd className="mt-1 break-all font-medium text-slate-800">{row.reference || 'Not provided'}</dd></div></dl>
      {Boolean(row.bill_overdue) && <p className="mt-3 text-sm font-medium text-red-700">Related bill is overdue · {row.due_date}</p>}{row.review_note && <p className="mt-3 break-words rounded-xl bg-slate-50 p-3 text-sm">Review note: {row.review_note}</p>}
      {(onReview || onReceipt) && <div className="mt-4 border-t border-slate-100 pt-4">{onReview && <button type="button" className={`${buttonClass} inline-flex min-h-11 items-center gap-2 px-4`} disabled={busy} onClick={onReview}><CheckCircle2 size={17} aria-hidden="true" />Review payment #{row.id}</button>}{onReceipt && <button type="button" className={`${secondaryClass} inline-flex min-h-11 items-center gap-2 px-4`} onClick={onReceipt}><Receipt size={16} aria-hidden="true" />View / print receipt</button>}</div>}
    </div>
  </article>;
}
