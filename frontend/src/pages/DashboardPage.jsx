import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BedDouble, Bell, Building2, CalendarDays, ClipboardList, CreditCard, DoorOpen, Receipt, RefreshCw, Users, Wallet, Wrench } from 'lucide-react';
import ApplicationUpdates from '../components/ApplicationUpdates';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, SectionCard } from '../components/AppUI';
import { Notice } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

const cardTones = {
  teal: 'border-t-brand-600 bg-gradient-to-br from-[#c7eee6] to-[#e7f8f3] text-brand-900',
  blue: 'border-t-[#3b7ca3] bg-gradient-to-br from-[#d4eafb] to-[#ecf5fc] text-[#153a56]',
  ocean: 'border-t-[#178693] bg-gradient-to-br from-[#c9edf0] to-[#e9f8f8] text-[#124b55]',
  violet: 'border-t-[#607ba1] bg-gradient-to-br from-[#dce7f5] to-[#f0f5fb] text-[#263f60]',
};

const iconTones = {
  teal: 'bg-white/70 text-brand-700',
  blue: 'bg-white/70 text-[#29658a]',
  ocean: 'bg-white/70 text-[#147685]',
  violet: 'bg-white/70 text-[#496991]',
};

const linkTones = {
  teal: 'from-[#d9f3eb] via-white to-white',
  blue: 'from-[#e0eef9] via-white to-white',
  ocean: 'from-[#d9f1f3] via-white to-white',
  violet: 'from-[#e7edf8] via-white to-white',
};

const linkIconTones = {
  teal: 'from-brand-600 to-brand-800',
  blue: 'from-[#3b7ca3] to-[#17466a]',
  ocean: 'from-[#178693] to-[#0b5265]',
  violet: 'from-[#607ba1] to-[#365b75]',
};

function DashboardMetric({ to, tone, icon: Icon, label, value, hint, status, photo }) {
  const Card = to ? Link : 'div';
  return <Card {...(to ? { to } : {})} className={`group flex min-h-44 flex-col rounded-2xl border border-x-white/80 border-b-white/80 border-t-4 p-5 shadow-[0_8px_24px_rgba(16,55,68,0.09)] ${to ? 'transition duration-200 hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(16,55,68,0.16)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700' : ''} ${cardTones[tone]}`}>
    <div className="flex items-start justify-between gap-3"><p className="text-xs font-bold uppercase tracking-[0.08em]">{label}</p>{photo ? <img src={photo} alt={`Room ${value}`} className="h-20 w-24 shrink-0 rounded-xl border-2 border-white/80 object-cover shadow-sm" /> : <span className={`rounded-xl p-2.5 shadow-sm ${iconTones[tone]}`}><Icon size={20} aria-hidden="true" /></span>}</div>
    <div className="mt-3 flex flex-wrap items-center gap-2"><p className="break-words text-3xl font-bold tracking-tight" aria-label={`${label}: ${value ?? 'no data yet'}`}>{value ?? '—'}</p>{status && <span className="rounded-full border border-current/15 bg-white/65 px-2.5 py-1 text-[11px] font-semibold">{status}</span>}</div>
    <div className="mt-auto flex items-end justify-between gap-3 border-t border-current/10 pt-3"><p className="text-xs leading-5 opacity-80">{hint}</p>{to && <ArrowRight size={18} className="shrink-0 transition group-hover:translate-x-1" aria-hidden="true" />}</div>
  </Card>;
}

function DashboardLink({ to, tone, icon: Icon, title, description }) {
  return <Link to={to} className={`group flex min-h-24 items-center gap-3 rounded-2xl border border-white bg-gradient-to-r p-4 text-slate-900 shadow-[0_6px_20px_rgba(16,55,68,0.08)] transition duration-200 hover:-translate-y-1 hover:border-brand-200 hover:shadow-[0_12px_25px_rgba(16,55,68,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${linkTones[tone]}`}>
    <span className={`rounded-xl bg-gradient-to-br p-3 text-white shadow-sm ${linkIconTones[tone]}`}><Icon size={21} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{title}</span><span className="mt-0.5 block text-xs leading-5 text-slate-600">{description}</span></span>
    <ArrowRight size={18} className="shrink-0 text-brand-700 transition group-hover:translate-x-1" aria-hidden="true" />
  </Link>;
}

function DashboardAlert({ finance, landlord }) {
  if (!finance) return null;
  const { overdue, due_soon, pending } = finance.summary;
  if (!overdue && !due_soon && !Number(pending)) return null;
  return <section aria-label="Items needing attention" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {overdue > 0 && <Alert to="/billing?tab=bills" tone="red" icon={CalendarDays} title={`${overdue} overdue ${overdue === 1 ? 'bill' : 'bills'}`} detail={landlord ? 'Review unpaid charges' : 'Check your due dates and balance'} />}
    {due_soon > 0 && <Alert to="/billing?tab=bills" tone="amber" icon={Receipt} title={`${due_soon} ${due_soon === 1 ? 'bill' : 'bills'} due soon`} detail="Due within seven days" />}
    {Number(pending) > 0 && <Alert to={landlord ? '/billing?tab=verify' : '/billing?tab=records'} tone="blue" icon={CreditCard} title={`${pesos(pending)} pending`} detail={landlord ? 'Confirm payments you received' : 'Waiting for landlord confirmation'} />}
  </section>;
}

function Alert({ to, tone, icon: Icon, title, detail }) {
  const colors = { red: 'border-red-200 bg-red-50 text-red-900', amber: 'border-amber-200 bg-amber-50 text-amber-900', blue: 'border-sky-200 bg-sky-50 text-sky-900' };
  return <Link to={to} className={`flex items-center gap-3 rounded-2xl border p-4 transition hover:shadow-md focus-visible:outline-2 focus-visible:outline-brand-600 ${colors[tone]}`}><Icon size={21} className="shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1"><strong className="block text-sm">{title}</strong><span className="mt-0.5 block text-xs opacity-80">{detail}</span></span><ArrowRight size={17} aria-hidden="true" /></Link>;
}

function OccupancyChart({ overview }) {
  const capacity = Number(overview?.capacity) || 0;
  const tenants = Number(overview?.tenants) || 0;
  const available = Math.max(0, capacity - tenants);
  const share = capacity ? Math.min(100, Math.round(100 * tenants / capacity)) : 0;
  return <SectionCard title="Room capacity" description="Current tenants across your rooms" action={<Link to="/rooms" className="text-sm font-semibold text-brand-700 hover:underline">View rooms</Link>}>
    {!capacity ? <EmptySection icon={DoorOpen} title="No rooms added yet" description="Add a room to see occupancy here." /> : <div className="flex flex-wrap items-center gap-7">
      <div role="img" aria-label={`${tenants} of ${capacity} spaces occupied, ${available} available`} className="relative grid h-40 w-40 shrink-0 place-items-center rounded-full" style={{ background: `conic-gradient(#0d9488 ${share}%, #e2e8f0 ${share}% 100%)` }}><div className="grid h-28 w-28 place-content-center rounded-full bg-white text-center"><strong className="text-3xl text-slate-900">{share}%</strong><span className="text-xs text-slate-500">occupied</span></div></div>
      <dl className="grid flex-1 grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-slate-50 p-4"><dt className="text-slate-500">Tenants</dt><dd className="mt-1 text-xl font-bold text-brand-800">{tenants}</dd></div><div className="rounded-xl bg-slate-50 p-4"><dt className="text-slate-500">Available spaces</dt><dd className="mt-1 text-xl font-bold text-slate-900">{available}</dd></div><div className="rounded-xl bg-slate-50 p-4"><dt className="text-slate-500">Rooms</dt><dd className="mt-1 text-xl font-bold text-slate-900">{overview.rooms}</dd></div><div className="rounded-xl bg-slate-50 p-4"><dt className="text-slate-500">Rooms with tenants</dt><dd className="mt-1 text-xl font-bold text-slate-900">{overview.occupied}</dd></div></dl>
    </div>}
  </SectionCard>;
}

function TenantMetric({ tone, icon: Icon, label, value, hint, status, photo }) {
  const colors = {
    teal: 'border-[#c4e9dd] bg-gradient-to-br from-[#e4f5ee] to-[#f6fbf8] text-[#174b3f]',
    ocean: 'border-[#c0e2e5] bg-gradient-to-br from-[#e3f2f4] to-[#f5fbfc] text-[#174953]',
    blue: 'border-[#c8def0] bg-gradient-to-br from-[#e7f2fa] to-[#f7fbfe] text-[#204861]',
    violet: 'border-[#d4dcf0] bg-gradient-to-br from-[#ebeff9] to-[#fafbfe] text-[#31466b]',
  };
  return <article className={`flex min-h-52 flex-col rounded-2xl border p-5 shadow-[0_8px_24px_rgba(17,54,72,0.07)] sm:p-6 ${colors[tone]}`}>
    <div className="flex items-start justify-between gap-3"><p className="text-xs font-bold uppercase tracking-[0.12em] opacity-85">{label}</p>{photo ? <img src={photo} alt={`Room ${value}`} className="h-24 w-28 shrink-0 rounded-xl border-2 border-white object-cover shadow-sm" /> : <span className="rounded-xl bg-white/75 p-3 shadow-sm"><Icon size={22} aria-hidden="true" /></span>}</div>
    <div className="mt-4 flex flex-wrap items-center gap-2"><p className="break-words text-2xl font-bold tracking-tight sm:text-3xl" aria-label={`${label}: ${value ?? 'no data yet'}`}>{value ?? '—'}</p>{status && <span className="rounded-full border border-current/10 bg-white/70 px-2.5 py-1 text-[11px] font-semibold">{status}</span>}</div>
    <p className="mt-auto border-t border-current/10 pt-3 text-xs leading-5 opacity-85">{hint}</p>
  </article>;
}

function TenantDashboard({ user, firstName, metrics, finance, overview, loading, error, onRefresh }) {
  return <div className="relative isolate overflow-hidden rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f7fafc] to-[#edf3fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-64 -z-10 h-80 w-80 rounded-full bg-[#dce9f7] blur-3xl" />
    <div className="space-y-7">
      <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">My home</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-[#0b2545] sm:text-3xl">Dashboard</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">Your room, bills, and payments at a glance.</p></div><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0b4350] shadow-sm transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" disabled={loading} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true" />Refresh</button></header>
      <Notice error={error} />
      <section className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b3643] via-[#0d4a50] to-brand-800 p-6 text-white shadow-[0_12px_28px_rgba(10,70,75,0.18)] sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="relative flex flex-wrap items-center gap-5">{user.photo ? <img src={user.photo} alt="Your profile" className="h-20 w-20 rounded-2xl border-4 border-white/70 object-cover shadow-lg" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white/50 bg-white/15 text-3xl font-bold shadow-lg" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>}<div><p className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-white">Welcome back</p><h2 className="mt-2 break-words text-2xl font-bold sm:text-3xl">Hi, {firstName}.</h2><p className="mt-1 max-w-xl text-sm leading-6 text-white/85">Stay on top of your room and payments.</p></div></div>
        <Link to="/profile" className="relative inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Tenant account<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
      <ApplicationUpdates landlord={false} />
      {loading ? <p role="status" className="text-sm text-slate-600">Loading dashboard records…</p> : !finance || !overview ? <p role="status" className="text-sm text-slate-600">Dashboard records could not be loaded. Use Refresh to try again.</p> : <>
        <DashboardAlert finance={finance} landlord={false} />
        <section aria-labelledby="tenant-summary"><div className="mb-4"><h2 id="tenant-summary" className="text-xl font-bold text-[#0b2545]">At a glance</h2><p className="mt-1 text-sm text-slate-600">Your current room and billing details.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(metric => <TenantMetric key={metric.label} {...metric} />)}</div></section>
      </>}
      <section aria-labelledby="tenant-links"><div className="mb-4"><h2 id="tenant-links" className="text-xl font-bold text-[#0b2545]">Your pages</h2><p className="mt-1 text-sm text-slate-600">Open the details or send a request.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><DashboardLink to="/available-rooms" tone="teal" icon={BedDouble} title="Available rooms" description="Browse rooms and track applications" /><DashboardLink to="/my-room" tone="teal" icon={DoorOpen} title="My room" description="Room and house rules" /><DashboardLink to="/billing" tone="ocean" icon={Receipt} title="Billing & Payments" description="Bills, payments, and history" /><DashboardLink to="/maintenance" tone="blue" icon={Wrench} title="Maintenance" description="Repair requests" /><DashboardLink to="/announcements" tone="violet" icon={Bell} title="Announcements" description="Property notices" /></div></section>
    </div>
  </div>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const landlord = user.role === 'landlord';
  const [overview, setOverview] = useState(null);
  const [finance, setFinance] = useState(null);
  const [roomPhoto, setRoomPhoto] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let active = true;
    Promise.all([api.get('/property-overview'), api.get('/finance')]).then(([property, records]) => {
      if (active) { setOverview(property.data); setFinance(records.data); }
    }).catch(e => { if (active) setError(errorMessage(e)); }).finally(() => { if (active) setLoading(false); });
    if (!landlord) api.get('/tenancy').then(({ data }) => {
      if (active) setRoomPhoto(data.assignment?.photo || null);
    }).catch(() => { if (active) setRoomPhoto(null); });
    return () => { active = false; };
  }, [refresh, landlord]);
  const firstName = user.full_name.trim().split(/\s+/)[0];
  const metrics = landlord ? [
    { label: 'Payments collected', icon: Wallet, value: finance && pesos(finance.summary.collected), hint: 'Confirmed payments across all bills', status: 'Confirmed', to: '/billing?tab=records', tone: 'teal' },
    { label: 'Rooms with tenants', icon: DoorOpen, value: overview?.occupied, hint: overview ? `${overview.rooms} total rooms` : 'Loading rooms', status: Number(overview?.occupied) > 0 ? 'Occupied' : 'None yet', to: '/rooms', tone: 'blue' },
    { label: 'Unpaid bills', icon: Receipt, value: finance?.summary.unpaid_bills, hint: finance ? `${finance.summary.overdue} overdue · ${finance.summary.due_soon} due soon` : 'Loading bills', status: finance?.summary.unpaid_bills ? 'To review' : 'Clear', to: '/billing?tab=bills', tone: 'ocean' },
    { label: 'Current tenants', icon: Users, value: overview?.tenants, hint: overview ? `${Math.max(0, Number(overview.capacity) - Number(overview.tenants))} spaces available` : 'Loading tenants', status: Number(overview?.tenants) > 0 ? 'Active' : 'None yet', to: '/tenants', tone: 'violet' },
  ] : [
    { label: 'My room', icon: DoorOpen, value: overview?.room, hint: overview?.room && overview.room !== 'Unassigned' ? 'Your assigned room' : 'No room assigned yet', status: overview?.room && overview.room !== 'Unassigned' ? 'Assigned' : 'No room', photo: roomPhoto, tone: 'teal' },
    { label: 'Outstanding balance', icon: Wallet, value: finance && pesos(finance.summary.outstanding), hint: 'Confirmed payments deducted', status: Number(finance?.summary.outstanding) > 0 ? 'To pay' : 'Settled', tone: 'ocean' },
    { label: 'Next bill due', icon: CalendarDays, value: finance?.summary.next_due || (finance ? 'None' : undefined), hint: 'Earliest unpaid due date', status: finance?.summary.next_due ? 'Due date' : 'No dues', tone: 'blue' },
    { label: 'Paid bills', icon: Receipt, value: finance?.summary.paid_bills, hint: 'Fully paid bills', status: 'Total', tone: 'violet' },
  ];
  if (!landlord) return <TenantDashboard user={user} firstName={firstName} metrics={metrics} finance={finance} overview={overview} loading={loading} error={error} onRefresh={() => { setLoading(true); setError(''); setRefresh(n => n + 1); }} />;
  return <div className="relative isolate overflow-hidden rounded-[28px] border border-white bg-gradient-to-br from-[#effaf9] via-[#f5fafc] to-[#eef3fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <div aria-hidden="true" className="pointer-events-none absolute -left-20 top-72 -z-10 h-80 w-80 rounded-full bg-brand-100/60 blur-3xl" />
    <div className="space-y-7">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><span className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-800">Overview</span><h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0b2545] sm:text-3xl">Dashboard</h1><p className="mt-1 max-w-2xl text-sm leading-6 text-slate-600">{landlord ? 'Your property, tenants, bills, and payments at a glance.' : 'Your room, bills, and payments at a glance.'}</p></div><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0b4350] shadow-sm transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" disabled={loading} onClick={() => { setLoading(true); setError(''); setRefresh(n => n + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh</button></div>
    <Notice error={error} />
    <section className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-2xl bg-gradient-to-r from-[#0b3643] via-[#0d4a50] to-brand-800 p-6 text-white shadow-[0_12px_28px_rgba(10,70,75,0.18)] sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      <div className="relative flex flex-wrap items-center gap-5">{user.photo ? <img src={user.photo} alt="Your profile" className="h-20 w-20 rounded-2xl border-4 border-white/70 object-cover shadow-lg" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white/50 bg-white/15 text-3xl font-bold shadow-lg" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>}<div><p className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-white">Welcome back</p><h2 className="mt-2 text-2xl font-bold sm:text-3xl">Hi, {firstName}.</h2><p className="mt-1 max-w-xl text-sm leading-6 text-white/85">{landlord ? 'See what needs attention across your boarding house.' : 'Stay on top of your room and payments.'}</p></div></div>
      <Link to="/profile" className="relative inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold capitalize text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{user.role} account<ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
    <ApplicationUpdates landlord />
    {loading ? <p role="status" className="text-sm text-slate-500">Loading dashboard records…</p> : !finance || !overview ? <p role="status" className="text-sm text-slate-500">Dashboard records could not be loaded. Use Refresh to try again.</p> : <>
      <DashboardAlert finance={finance} landlord={landlord} />
      <section aria-label="Overview figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(metric => <DashboardMetric key={metric.label} {...metric} />)}</section>
    </>}
    <section aria-labelledby="dashboard-links"><div className="mb-4"><h2 id="dashboard-links" className="text-xl font-bold text-[#0b2545]">Go to</h2><p className="mt-1 text-sm text-slate-600">Quick access to {landlord ? 'your boarding house pages' : 'your room and tenant services'}</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {landlord ? <><DashboardLink to="/property" tone="teal" icon={Building2} title="Boarding house" description="Details and house rules" /><DashboardLink to="/rooms" tone="blue" icon={DoorOpen} title="Rooms" description="Capacity and room photos" /><DashboardLink to="/tenants" tone="violet" icon={Users} title="Tenants" description="Invitations and assignments" /><DashboardLink to="/applications" tone="ocean" icon={ClipboardList} title="Applications" description="Review room requests" /></> : <DashboardLink to="/my-room" tone="teal" icon={DoorOpen} title="My room" description="Room and house rules" />}
      <DashboardLink to="/billing" tone="ocean" icon={Receipt} title="Billing & Payments" description="Bills, payments, and history" /><DashboardLink to="/maintenance" tone="blue" icon={Wrench} title="Maintenance" description="Repair requests" /><DashboardLink to="/announcements" tone="violet" icon={Bell} title="Announcements" description="Property notices" />
    </div></section>
    {!loading && overview && finance && landlord && <OccupancyChart overview={overview} />}
    </div>
  </div>;
}
