import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Banknote, CalendarDays, CheckCircle2, CircleAlert, CreditCard, Landmark, Receipt, RefreshCw, Smartphone, Wallet } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../services/api';
import { errorMessage, pesos } from '../services/records';
import { EmptySection, SectionCard } from './AppUI';
import { Field, Notice, buttonClass, secondaryClass, inputClass } from './RecordForm';
import StatusBadge from './StatusBadge';
import PaymentReceipt from './PaymentReceipt';

const emptyBill = { assignment_id: '', title: 'Monthly rent', billing_period: '', amount: '', due_date: '' };
const emptyPayment = () => ({ bill_id: '', amount: '', method: 'Cash', reference: '', submission_key: crypto.randomUUID() });
const methods = [
  { name: 'Cash', icon: Banknote, description: 'Hand payment to your landlord.', card: 'border-[#b9e2d1] bg-gradient-to-br from-[#e6f6ee] to-[#f5fbf7] text-[#194b3c]', iconStyle: 'bg-[#ccebdc] text-[#176348]' },
  { name: 'GCash', icon: Smartphone, description: 'Use the details your landlord provides.', card: 'border-[#bddcf0] bg-gradient-to-br from-[#e5f3fb] to-[#f5fafe] text-[#194b6c]', iconStyle: 'bg-[#d0e8f8] text-[#23658d]' },
  { name: 'Bank Transfer', icon: Landmark, description: 'Use the account details your landlord provides.', card: 'border-[#cbd7e9] bg-gradient-to-br from-[#e9eef8] to-[#f6f8fc] text-[#2b4668]', iconStyle: 'bg-[#d9e3f2] text-[#3c5b83]' },
];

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
        if (active) { setData(finance.data); setTenants(people.data.tenants || []); setAssignment(people.data.assignment || null); }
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

  const summary = data?.summary;
  const openBills = data?.bills.filter(bill => Number(bill.available) > 0) || [];
  const selectedBill = data?.bills.find(bill => String(bill.id) === payment.bill_id);
  const pendingPayments = data?.payments.filter(item => item.status === 'Pending') || [];

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Finances</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0b2545] sm:text-3xl">Billing & Payments</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{owner ? 'Manage bills, review payments, and keep your records in one place.' : 'See your bills, record a payment, and check its status.'}</p></div><button type="button" className={`${secondaryClass} inline-flex items-center gap-2 bg-white`} disabled={loading || busy} onClick={() => { setError(''); setLoading(true); setAttempt(value => value + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh records</button></header>
    <Notice error={error} message={message} />
    <nav aria-label="Billing sections" className="flex gap-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">{tabs.map(item => <Link key={item.id} to={`/billing?tab=${item.id}`} aria-current={tab === item.id ? 'page' : undefined} className={`shrink-0 rounded-xl px-4 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${tab === item.id ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'}`}>{item.label}{item.id === 'verify' && pendingPayments.length > 0 && <span className={`ml-2 rounded-full px-2 py-0.5 text-xs ${tab === item.id ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-900'}`}>{pendingPayments.length}</span>}</Link>)}</nav>
    {loading ? <p role="status" className="text-sm text-slate-600">Loading financial records…</p> : !data ? <button type="button" className={secondaryClass} onClick={() => { setError(''); setLoading(true); setAttempt(value => value + 1); }}>Try again</button> : <>
      <section aria-label="Billing overview" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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
      </section>
      {(summary.overdue > 0 || summary.due_soon > 0) && <div role="status" className={`flex gap-3 rounded-xl border p-4 text-sm ${summary.overdue ? 'border-red-200 bg-red-50 text-red-800' : 'border-amber-200 bg-amber-50 text-amber-800'}`}><CircleAlert size={20} className="shrink-0" aria-hidden="true" /><p>{summary.overdue} overdue bill(s). {summary.due_soon} bill(s) due within seven days. Pending payments do not clear a bill until confirmed.</p></div>}
      {tab === 'bills' && <>
        {owner ? <SectionCard title="Create a bill" description="Choose a current tenant and enter the charge. Rent is suggested from their agreement."><form onSubmit={event => { event.preventDefault(); submit('/finance/bills', billForm, () => setBillForm(emptyBill)); }}><fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="text-sm font-medium text-slate-700">Tenant<select required className={inputClass} value={billForm.assignment_id} onChange={event => { const tenant = tenants.find(item => String(item.id) === event.target.value); setBillForm({ ...billForm, assignment_id: event.target.value, amount: tenant?.agreed_rent ?? '' }); }}><option value="">Choose a tenant</option>{tenants.map(tenant => <option key={tenant.id} value={tenant.id}>{tenant.full_name} · Room {tenant.room_number}</option>)}</select></label>
          <Field label="Bill title" required maxLength={150} value={billForm.title} onChange={event => setBillForm({ ...billForm, title: event.target.value })} />
          <Field label="Billing month" type="month" required value={billForm.billing_period} onChange={event => setBillForm({ ...billForm, billing_period: event.target.value })} />
          <Field label="Amount (PHP)" type="number" required min="0.01" step="0.01" max="99999999.99" value={billForm.amount} onChange={event => setBillForm({ ...billForm, amount: event.target.value })} />
          <Field label="Due date" type="date" required value={billForm.due_date} onChange={event => setBillForm({ ...billForm, due_date: event.target.value })} />
          <div className="flex items-end"><button className={buttonClass} disabled={!tenants.length || busy}>{busy ? 'Saving…' : 'Create bill'}</button></div>
        </fieldset></form>{!tenants.length && <p className="mt-3 text-sm text-slate-500">Assign a tenant to a room before creating a bill.</p>}</SectionCard> : assignment && <SectionCard title="Your agreed room rent" description="Your room agreement is shown here even before your landlord issues a bill."><div className="flex flex-wrap justify-between gap-4"><div><p className="font-semibold">{assignment.name} · Room {assignment.room_number}</p><p className="mt-2 text-sm text-slate-500">Move-in date: {assignment.move_in_date}</p></div><p className="text-2xl font-bold text-brand-800">{pesos(assignment.agreed_rent)}<span className="text-sm font-normal"> / month</span></p></div>{!data.bills.length && <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">Your landlord has not issued a bill yet. Your rent agreement does not set a payment due date. Ask your landlord to create your bill.</p>}</SectionCard>}
        <SectionCard title="Bills" description="Charges, due dates, and confirmed balances." action={<Filter value={billFilter} onChange={setBillFilter} options={['All', 'Unpaid', 'Due soon', 'Overdue', 'Partial', 'Paid']} />}>
          {!data.bills.filter(row => billFilter === 'All' || row.status === billFilter).length ? <EmptySection icon={Receipt} title={data.bills.length ? 'No matching bills' : 'No bills issued yet'} description={data.bills.length ? 'Try another status filter.' : owner ? 'Use Create a bill above to assign a charge and due date to a tenant.' : 'Your issued bills will appear here when your landlord creates them.'} /> : <div className="grid gap-4 lg:grid-cols-2">{data.bills.filter(row => billFilter === 'All' || row.status === billFilter).map(row => <BillCard key={row.id} row={row} owner={owner} />)}</div>}
        </SectionCard>
      </>}
      {tab === 'pay' && !owner && <>
        <PaymentMethodCards selected={payment.method} onSelect={method => setPayment(current => ({ ...current, method }))} busy={busy} />
        <SectionCard title="Submit a payment" description="Pay using the details provided by your landlord, then record it here. This form does not transfer money.">
          {!openBills.length && <p className="mb-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">{!data.bills.length ? 'Your landlord has not issued a bill yet. You can choose a payment method now, but need an issued bill before submitting payment.' : 'All bills are paid or covered by pending submissions. Wait for confirmation before submitting another payment.'}</p>}
          <form onSubmit={event => { event.preventDefault(); if (openBills.length) submit('/finance/payments', payment, () => setPayment(emptyPayment())); }}><fieldset disabled={busy || !openBills.length} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">Bill<select required className={inputClass} value={payment.bill_id} onChange={event => { const bill = openBills.find(item => String(item.id) === event.target.value); setPayment({ ...payment, bill_id: event.target.value, amount: bill?.available ?? '', submission_key: crypto.randomUUID() }); }}><option value="">Choose a bill</option>{openBills.map(bill => <option key={bill.id} value={bill.id}>#{bill.id} · {bill.title} · {bill.billing_period} · {pesos(bill.available)}</option>)}</select></label>
            <Field label="Amount (PHP)" required type="number" min="0.01" step="0.01" max={selectedBill?.available || '99999999.99'} value={payment.amount} onChange={event => setPayment({ ...payment, amount: event.target.value })} />
            <Field label={payment.method === 'Cash' ? 'Receipt or note (optional)' : 'Transaction reference'} required={payment.method !== 'Cash'} maxLength={150} value={payment.reference} onChange={event => setPayment({ ...payment, reference: event.target.value })} />
            <div className="rounded-xl bg-brand-50 p-3 text-sm text-brand-900"><strong>Selected method: {payment.method}</strong><p className="mt-1">Every submission needs landlord confirmation. Partial payments are allowed.</p></div>
            <button className={buttonClass}>{busy ? 'Submitting…' : 'Submit for confirmation'}</button>
          </fieldset></form>
        </SectionCard>
      </>}
      {tab === 'records' && <SectionCard title="Payment records" description="Submitted payments and their current status." action={<Filter value={paymentFilter} onChange={setPaymentFilter} options={['All', 'Pending', 'Paid', 'Rejected']} />}>
        {!data.payments.filter(row => paymentFilter === 'All' || row.status === paymentFilter).length ? <EmptySection icon={CreditCard} title={data.payments.length ? 'No matching payments' : 'No payments submitted yet'} description={data.payments.length ? 'Try another status filter.' : 'Submitted payments will appear here with their confirmation status.'} /> : <div className="grid gap-4 lg:grid-cols-2">{data.payments.filter(row => paymentFilter === 'All' || row.status === paymentFilter).map(row => <PaymentCard key={row.id} row={row} owner={owner} onReceipt={!owner && row.status === 'Paid' ? () => setReceipt(row) : undefined} />)}</div>}
      </SectionCard>}
      {tab === 'verify' && owner && <>
        <SectionCard title="Payment verification" description="Confirm a submission only after checking that you received the money.">
          {!pendingPayments.length ? <EmptySection icon={CheckCircle2} title="Nothing to review" description="New tenant payment submissions will appear here." /> : <div className="grid gap-4 lg:grid-cols-2">{pendingPayments.map(row => <PaymentCard key={row.id} row={row} owner onReview={() => setReview({ id: row.id, status: 'Paid', review_note: '' })} busy={busy} />)}</div>}
        </SectionCard>
        {review && <SectionCard title={`Review payment #${review.id}`} description="Confirm only after checking that you received the money."><form onSubmit={event => { event.preventDefault(); submit(`/finance/payments/${review.id}/review`, review, () => setReview(null)); }}><fieldset disabled={busy} className="space-y-4"><label className="block text-sm font-medium">Decision<select className={inputClass} value={review.status} onChange={event => setReview({ ...review, status: event.target.value })}><option value="Paid">Confirm received</option><option value="Rejected">Reject submission</option></select></label><Field label="Review note (required for rejection)" maxLength={500} required={review.status === 'Rejected'} value={review.review_note} onChange={event => setReview({ ...review, review_note: event.target.value })} /><div className="flex gap-3"><button className={buttonClass}>{busy ? 'Saving…' : 'Save decision'}</button><button type="button" className={secondaryClass} onClick={() => setReview(null)}>Cancel</button></div></fieldset></form></SectionCard>}
      </>}
      {tab === 'methods' && owner && <PaymentMethodCards owner />}
    </>}
    {receipt && <PaymentReceipt payment={receipt} onClose={() => setReceipt(null)} />}
  </div>;
}

function FinanceMetric({ label, value, hint, icon: Icon, tone }) {
  const styles = { navy: 'bg-[#102b45] text-white', teal: 'bg-[#0d766d] text-white', mint: 'bg-[#e4f5ef] text-[#174a50]', sky: 'bg-[#eaf3f9] text-[#234a61]' };
  return <div className={`min-h-36 rounded-2xl p-5 shadow-sm ${styles[tone]}`}><div className="flex items-start justify-between gap-3"><p className="text-sm font-semibold">{label}</p><Icon size={20} aria-hidden="true" /></div><p className="mt-5 break-words text-2xl font-bold">{value}</p><p className="mt-1 text-xs opacity-80">{hint}</p></div>;
}

function Filter({ value, onChange, options }) {
  return <label className="text-sm text-slate-600">Status<select className={inputClass} value={value} onChange={event => onChange(event.target.value)}>{options.map(option => <option key={option}>{option}</option>)}</select></label>;
}

function PaymentMethodCards({ owner = false, selected, onSelect, busy = false }) {
  return <SectionCard title="Payment methods" description={owner ? 'Tenants can record payments using these methods. Review each submission after receiving the money.' : 'Choose how you will pay your landlord. You can choose a method before a bill is issued.'}><div className="grid gap-4 sm:grid-cols-3">{methods.map(({ name, icon: Icon, description, card, iconStyle }) => {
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
  })}</div></SectionCard>;
}

function BillCard({ row, owner }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-start gap-3">{row.tenant_photo ? <img src={row.tenant_photo} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-brand-100" /> : <span aria-hidden="true" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-800">{row.full_name?.trim().charAt(0).toUpperCase() || 'T'}</span>}<div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Bill #{row.id}</p><h3 className="mt-1 break-words font-bold text-slate-900">{row.title}</h3><p className="mt-1 break-words text-sm text-slate-500">{owner ? `${row.full_name} · ` : ''}Room {row.room_number} · {row.billing_period}</p></div></div><StatusBadge status={row.status} /></div><p className="mt-4 text-2xl font-bold text-[#0b2545]">{pesos(row.amount)}</p><dl className="mt-4 grid grid-cols-2 gap-3 text-sm"><div><dt className="text-slate-500">Remaining</dt><dd className="font-semibold text-slate-900">{pesos(row.balance)}</dd></div><div><dt className="text-slate-500">Due date</dt><dd className="font-medium">{row.due_date}</dd></div><div><dt className="text-slate-500">Confirmed</dt><dd>{pesos(row.paid)}</dd></div><div><dt className="text-slate-500">Pending</dt><dd>{pesos(row.pending)}</dd></div></dl><progress className="mt-4 h-2 w-full accent-teal-600" aria-label={`Bill ${row.id} paid amount`} value={Number(row.paid)} max={Number(row.amount)} /></article>;
}

function PaymentCard({ row, owner, onReview, onReceipt, busy }) {
  return <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Payment #{row.id}</p><h3 className="mt-1 font-bold text-slate-900">{row.title}</h3><p className="mt-1 text-sm text-slate-500">{owner ? `${row.full_name} · ` : ''}Room {row.room_number} · {row.billing_period}</p></div><StatusBadge status={row.status} /></div><p className="mt-4 text-2xl font-bold text-[#0b2545]">{pesos(row.amount)}</p><p className="mt-2 text-sm text-slate-600">{row.method} · {new Date(row.created_at).toLocaleString('en-PH')}</p><p className="mt-2 break-all text-sm text-slate-500">Reference: {row.reference || 'Not provided'}</p>{Boolean(row.bill_overdue) && <p className="mt-2 text-sm font-medium text-red-700">Related bill is overdue · {row.due_date}</p>}{row.review_note && <p className="mt-3 break-words rounded-xl bg-slate-50 p-3 text-sm">Review note: {row.review_note}</p>}{onReview && <button type="button" className={`${buttonClass} mt-4`} disabled={busy} onClick={onReview}>Review payment #{row.id}</button>}{onReceipt && <button type="button" className={`${secondaryClass} mt-4 inline-flex items-center gap-2`} onClick={onReceipt}><Receipt size={16} aria-hidden="true" />View / print receipt</button>}</article>;
}
