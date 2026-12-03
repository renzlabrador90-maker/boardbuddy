import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BedDouble, Bell, Building2, CalendarDays, ClipboardList, CreditCard, DoorOpen, Receipt, RefreshCw, Users, Wallet, Wrench } from 'lucide-react';
import ApplicationUpdates from '../components/ApplicationUpdates';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, SectionCard } from '../components/AppUI';
import { Notice } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import moneyPhoto from '../assets/money.jpg';

const cardTones = {
  teal: 'border-[#0b625e] bg-gradient-to-br from-[#0d8279] to-[#0b625e] text-white',
  blue: 'border-[#183d55] bg-gradient-to-br from-[#173e59] to-[#0b2545] text-white',
  ocean: 'border-[#b8dfd7] bg-gradient-to-br from-[#d8f0e9] to-[#f1faf7] text-[#0d4c4c]',
  violet: 'border-[#cedfe1] bg-gradient-to-br from-[#e4f0f0] to-[#f5faf9] text-[#173e50]',
};

const iconTones = {
  teal: 'bg-white/15 text-white',
  blue: 'bg-white/15 text-white',
  ocean: 'bg-white/75 text-[#0b625e]',
  violet: 'bg-white/75 text-[#174b58]',
};

const linkTones = {
  teal: 'from-[#d7efe5] to-[#eff9f4]',
  blue: 'from-[#dcebef] to-[#f0f7f8]',
  ocean: 'from-[#d6eee9] to-[#f0f8f5]',
  violet: 'from-[#e0eaec] to-[#f3f8f7]',
};

const linkIconTones = {
  teal: 'from-brand-600 to-brand-800',
  blue: 'from-[#286b72] to-[#0b3c54]',
  ocean: 'from-[#188d83] to-[#0b625e]',
  violet: 'from-[#477b7b] to-[#244f60]',
};

function TenantAvatars({ tenants, total }) {
  const withoutPhoto = Math.max(0, Number(total) - tenants.length);
  return <div className="flex max-w-[65%] shrink-0 items-center overflow-x-auto rounded-2xl border border-white bg-white/65 p-2" aria-label="Current tenant profile photos">
    <div className="flex -space-x-2 pl-2">
      {tenants.map(tenant => <img key={tenant.id} src={tenant.photo} alt={tenant.full_name} title={tenant.full_name} className="h-10 w-10 shrink-0 rounded-full border-[3px] border-white object-cover shadow-sm" />)}
      {withoutPhoto > 0 && <span title={`${withoutPhoto} tenant${withoutPhoto === 1 ? '' : 's'} without a profile photo`} aria-label={`${withoutPhoto} tenant${withoutPhoto === 1 ? '' : 's'} without a profile photo`} className="grid h-10 w-10 shrink-0 place-items-center rounded-full border-[3px] border-white bg-[#0b2545] text-xs font-bold text-white shadow-sm">+{withoutPhoto}</span>}
    </div>
  </div>;
}

function DashboardMetric({ to, tone, icon: Icon, label, value, hint, status, rooms, avatars, illustration }) {
  const Card = to ? Link : 'div';
  const dark = tone === 'teal' || tone === 'blue';
  return <Card {...(to ? { to } : {})} className={`group relative flex min-h-52 flex-col overflow-hidden rounded-[22px] border p-5 shadow-[0_10px_24px_rgba(16,55,68,0.10)] sm:p-6 ${to ? 'transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_32px_rgba(16,55,68,0.18)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700' : ''} ${cardTones[tone]}`}>
    <div aria-hidden="true" className={`pointer-events-none absolute -right-8 -top-12 h-36 w-36 rounded-full blur-2xl ${dark ? 'bg-white/10' : 'bg-white/55'}`} />
    <p className="relative text-[15px] font-bold leading-5">{label}</p>
    <div className="relative mt-4 flex min-h-20 items-center justify-between gap-2">
      <div className="min-w-0"><p className="break-words text-[clamp(1.65rem,2.25vw,2.1rem)] font-bold leading-tight tracking-tight" aria-label={`${label}: ${value ?? 'no data yet'}`}>{value ?? '—'}</p>{status && <span className={`mt-2 inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${dark ? 'border-white/20 bg-white/15' : 'border-current/15 bg-white/70'}`}>{status}</span>}</div>
      {rooms?.length ? <div className="flex shrink-0 gap-1.5 rounded-2xl border border-white/20 bg-white/10 p-1.5 shadow-inner" aria-label="Occupied room previews">{rooms.map((room, index) => <span key={`${room.room_number}-${index}`} className="relative block h-[72px] w-12 overflow-hidden rounded-xl border border-white/75 bg-[#0b4350] shadow-[0_3px_8px_rgba(0,0,0,0.18)]">{room.photo ? <img src={room.photo} alt={`Room ${room.room_number}`} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transform-none" /> : <span className="grid h-full place-items-center text-white"><DoorOpen size={20} aria-hidden="true" /></span>}<span className="absolute inset-x-0 bottom-0 truncate bg-[#0b2545]/90 px-0.5 py-0.5 text-center text-[10px] font-bold text-white">{room.room_number}</span></span>)}</div> : Array.isArray(avatars) && Number(value) > 0 ? <TenantAvatars tenants={avatars} total={value} /> : illustration ? <span className="relative block h-20 w-20 shrink-0 overflow-hidden rounded-2xl border-2 border-white/50 bg-white/10 shadow-[0_6px_16px_rgba(0,0,0,0.18)]"><img src={illustration} alt="Philippine peso banknotes" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110 motion-reduce:transform-none" /></span> : <span className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl border ${dark ? 'border-white/20' : 'border-white'} ${iconTones[tone]}`}><Icon size={27} strokeWidth={1.8} aria-hidden="true" /></span>}
    </div>
    <div className="relative mt-auto flex items-end justify-between gap-3 border-t border-current/15 pt-4"><p className="text-sm leading-5 opacity-85">{hint}</p>{to && <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition group-hover:translate-x-1 ${dark ? 'bg-white/15' : 'bg-white/75'}`}><ArrowRight size={17} aria-hidden="true" /></span>}</div>
  </Card>;
}

function DashboardLink({ to, tone, icon: Icon, title, description }) {
  return <Link to={to} className={`group flex min-h-28 items-center gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r p-4 text-slate-900 shadow-[0_6px_20px_rgba(16,55,68,0.07)] transition duration-200 hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_12px_25px_rgba(16,55,68,0.14)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${linkTones[tone]}`}>
    <span className={`rounded-xl bg-gradient-to-br p-3 text-white shadow-sm ${linkIconTones[tone]}`}><Icon size={22} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1"><span className="block text-[15px] font-bold text-[#0b2545]">{title}</span><span className="mt-1 block text-sm leading-5 text-slate-600">{description}</span></span>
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
      <dl className="grid flex-1 grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-brand-50 p-4"><dt className="font-medium text-brand-900">Tenants</dt><dd className="mt-1 text-2xl font-bold text-brand-800">{tenants}</dd></div><div className="rounded-xl bg-[#eef5fb] p-4"><dt className="font-medium text-[#234a61]">Available spaces</dt><dd className="mt-1 text-2xl font-bold text-[#0b2545]">{available}</dd></div><div className="rounded-xl bg-[#eef5fb] p-4"><dt className="font-medium text-[#234a61]">Rooms</dt><dd className="mt-1 text-2xl font-bold text-[#0b2545]">{overview.rooms}</dd></div><div className="rounded-xl bg-brand-50 p-4"><dt className="font-medium text-brand-900">Rooms with tenants</dt><dd className="mt-1 text-2xl font-bold text-brand-800">{overview.occupied}</dd></div></dl>
    </div>}
  </SectionCard>;
}

function TenantMetric({ tone, icon: Icon, label, value, hint, status, photo }) {
  const colors = {
    teal: 'border-[#0b625e] bg-gradient-to-br from-[#0d8279] to-[#0b625e] text-white',
    ocean: 'border-[#183d55] bg-gradient-to-br from-[#173e59] to-[#0b2545] text-white',
    blue: 'border-[#b8dfd7] bg-gradient-to-br from-[#d8f0e9] to-[#f1faf7] text-[#0d4c4c]',
    violet: 'border-[#cedfe1] bg-gradient-to-br from-[#e4f0f0] to-[#f5faf9] text-[#173e50]',
  };
  const dark = tone === 'teal' || tone === 'ocean';
  return <article className={`flex min-h-48 flex-col rounded-2xl border p-5 shadow-[0_10px_24px_rgba(16,55,68,0.10)] sm:p-6 ${colors[tone]}`}>
    <div className="flex items-start justify-between gap-3"><p className="text-[15px] font-semibold leading-5">{label}</p>{photo ? <img src={photo} alt={`Room ${value}`} className="h-20 w-24 shrink-0 rounded-xl border-2 border-white/80 object-cover shadow-sm" /> : <span className={`rounded-xl p-2.5 ${dark ? 'bg-white/15 text-white' : 'bg-white/75 text-current'}`}><Icon size={21} aria-hidden="true" /></span>}</div>
    <div className="mt-5 flex flex-wrap items-center gap-2.5"><p className="break-words text-3xl font-bold tracking-tight" aria-label={`${label}: ${value ?? 'no data yet'}`}>{value ?? '—'}</p>{status && <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${dark ? 'border border-white/20 bg-white/15 text-white' : 'border border-current/15 bg-white/75 text-current'}`}>{status}</span>}</div>
    <p className="mt-auto border-t border-current/10 pt-3 text-sm leading-5 opacity-85">{hint}</p>
  </article>;
}

function TenantDashboard({ user, firstName, metrics, finance, overview, roomPhoto, loading, error, onRefresh }) {
  return <div className="space-y-7 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">My home</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0b2545] sm:text-[2.15rem]">Dashboard</h1><p className="mt-2 max-w-xl text-[15px] leading-6 text-slate-600">Your room, bills, and payments at a glance.</p></div><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0b4350] shadow-sm transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" disabled={loading} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true" />Refresh</button></header>
      <Notice error={error} />
      <section className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[22px] bg-gradient-to-r from-[#0b2545] via-[#0b4350] to-brand-800 bg-cover bg-center p-6 text-white shadow-[0_14px_30px_rgba(10,70,75,0.18)] sm:p-8" style={roomPhoto ? { backgroundImage: `linear-gradient(90deg, rgba(11,37,69,0.98), rgba(11,67,80,0.91) 66%, rgba(11,67,80,0.62)), url("${roomPhoto}")` } : undefined}>
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
        <div className="relative flex flex-wrap items-center gap-5">{user.photo ? <img src={user.photo} alt="Your profile" className="h-20 w-20 rounded-2xl border-4 border-white/70 object-cover shadow-lg" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white/50 bg-white/15 text-3xl font-bold shadow-lg" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>}<div><p className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.1em] text-white">Welcome back</p><h2 className="mt-2 break-words text-3xl font-bold sm:text-4xl">Hi, {firstName}.</h2><p className="mt-1 max-w-xl text-[15px] leading-6 text-white/90">Stay on top of your room and payments.</p></div></div>
        <Link to="/profile" className="relative inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">Tenant account<ArrowRight size={16} aria-hidden="true" /></Link>
      </section>
      <ApplicationUpdates landlord={false} />
      {loading ? <p role="status" className="text-sm text-slate-600">Loading dashboard records…</p> : !finance || !overview ? <p role="status" className="text-sm text-slate-600">Dashboard records could not be loaded. Use Refresh to try again.</p> : <>
        <DashboardAlert finance={finance} landlord={false} />
        <section aria-labelledby="tenant-summary"><div className="mb-4"><h2 id="tenant-summary" className="text-xl font-bold text-[#0b2545]">At a glance</h2><p className="mt-1 text-sm text-slate-600">Your current room and billing details.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(metric => <TenantMetric key={metric.label} {...metric} />)}</div></section>
      </>}
      <section aria-labelledby="tenant-links"><div className="mb-4"><h2 id="tenant-links" className="text-xl font-bold text-[#0b2545]">Your pages</h2><p className="mt-1 text-sm text-slate-600">Open the details or send a request.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"><DashboardLink to="/available-rooms" tone="teal" icon={BedDouble} title="Available rooms" description="Browse rooms and track applications" /><DashboardLink to="/my-room" tone="teal" icon={DoorOpen} title="My room" description="Room and house rules" /><DashboardLink to="/billing" tone="ocean" icon={Receipt} title="Billing & Payments" description="Bills, payments, and history" /><DashboardLink to="/maintenance" tone="blue" icon={Wrench} title="Maintenance" description="Repair requests" /><DashboardLink to="/announcements" tone="violet" icon={Bell} title="Announcements" description="Property notices" /></div></section>
  </div>;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const landlord = user.role === 'landlord';
  const [overview, setOverview] = useState(null);
  const [finance, setFinance] = useState(null);
  const [roomPhoto, setRoomPhoto] = useState(null);
  const [cardVisuals, setCardVisuals] = useState({ rooms: [], tenants: null });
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
    if (landlord) api.get('/dashboard-card-visuals').then(({ data }) => {
      if (active) setCardVisuals(data);
    }).catch(() => { if (active) setCardVisuals({ rooms: [], tenants: null }); });
    return () => { active = false; };
  }, [refresh, landlord]);
  const firstName = user.full_name.trim().split(/\s+/)[0];
  const metrics = landlord ? [
    { label: 'Payments collected', icon: Wallet, value: finance && pesos(finance.summary.collected), hint: 'Confirmed payments across all bills', status: 'Confirmed', to: '/billing?tab=records', tone: 'teal', illustration: moneyPhoto },
    { label: 'Rooms with tenants', icon: DoorOpen, value: overview?.occupied, hint: overview ? `${overview.rooms} total rooms` : 'Loading rooms', status: Number(overview?.occupied) > 0 ? 'Occupied' : 'None yet', to: '/rooms', tone: 'blue', rooms: cardVisuals.rooms },
    { label: 'Unpaid bills', icon: Receipt, value: finance?.summary.unpaid_bills, hint: finance ? `${finance.summary.overdue} overdue · ${finance.summary.due_soon} due soon` : 'Loading bills', status: finance?.summary.unpaid_bills ? 'To review' : 'Clear', to: '/billing?tab=bills', tone: 'ocean' },
    { label: 'Current tenants', icon: Users, value: overview?.tenants, hint: overview ? `${Math.max(0, Number(overview.capacity) - Number(overview.tenants))} spaces available` : 'Loading tenants', status: Number(overview?.tenants) > 0 ? 'Active' : 'None yet', to: '/tenants', tone: 'violet', avatars: cardVisuals.tenants },
  ] : [
    { label: 'My room', icon: DoorOpen, value: overview?.room, hint: overview?.room && overview.room !== 'Unassigned' ? 'Your assigned room' : 'No room assigned yet', status: overview?.room && overview.room !== 'Unassigned' ? 'Assigned' : 'No room', photo: roomPhoto, tone: 'teal' },
    { label: 'Outstanding balance', icon: Wallet, value: finance && pesos(finance.summary.outstanding), hint: 'Confirmed payments deducted', status: Number(finance?.summary.outstanding) > 0 ? 'To pay' : 'Settled', tone: 'ocean' },
    { label: 'Next bill due', icon: CalendarDays, value: finance?.summary.next_due || (finance ? 'None' : undefined), hint: 'Earliest unpaid due date', status: finance?.summary.next_due ? 'Due date' : 'No dues', tone: 'blue' },
    { label: 'Paid bills', icon: Receipt, value: finance?.summary.paid_bills, hint: 'Fully paid bills', status: 'Total', tone: 'violet' },
  ];
  if (!landlord) return <TenantDashboard user={user} firstName={firstName} metrics={metrics} finance={finance} overview={overview} roomPhoto={roomPhoto} loading={loading} error={error} onRefresh={() => { setLoading(true); setError(''); setRefresh(n => n + 1); }} />;
  return <div className="space-y-8 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><span className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-xs font-bold uppercase tracking-[0.12em] text-brand-800">Overview</span><h1 className="mt-3 text-3xl font-bold tracking-tight text-[#0b2545] sm:text-[2.15rem]">Dashboard</h1><p className="mt-1 max-w-2xl text-[15px] leading-6 text-slate-600">Your property, tenants, bills, and payments at a glance.</p></div><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-[#0b4350] shadow-sm transition hover:border-brand-300 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" disabled={loading} onClick={() => { setLoading(true); setError(''); setRefresh(n => n + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh</button></div>
    <Notice error={error} />
    <section className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[22px] bg-gradient-to-r from-[#0b2545] via-[#0b4350] to-brand-800 p-6 text-white shadow-[0_14px_30px_rgba(10,70,75,0.18)] sm:p-8">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-30" style={{ backgroundImage: 'linear-gradient(to right, rgba(255,255,255,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.14) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
      <div className="relative flex flex-wrap items-center gap-5">{user.photo ? <img src={user.photo} alt="Your profile" className="h-20 w-20 rounded-2xl border-4 border-white/70 object-cover shadow-lg" /> : <span className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white/50 bg-white/15 text-3xl font-bold shadow-lg" aria-hidden="true">{firstName.charAt(0).toUpperCase()}</span>}<div><p className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold uppercase tracking-[0.1em] text-white">Welcome back</p><h2 className="mt-2 text-3xl font-bold sm:text-4xl">Hi, {firstName}.</h2><p className="mt-1 max-w-xl text-[15px] leading-6 text-white/90">See what needs attention across your boarding house.</p></div></div>
      <Link to="/profile" className="relative inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold capitalize text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">{user.role} account<ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
    <ApplicationUpdates landlord />
    {loading ? <p role="status" className="text-sm text-slate-500">Loading dashboard records…</p> : !finance || !overview ? <p role="status" className="text-sm text-slate-500">Dashboard records could not be loaded. Use Refresh to try again.</p> : <>
      <DashboardAlert finance={finance} landlord={landlord} />
      <section aria-labelledby="landlord-summary"><div className="mb-4"><h2 id="landlord-summary" className="text-xl font-bold text-[#0b2545]">At a glance</h2><p className="mt-1 text-sm text-slate-600">Live totals from your rooms, tenants, and bills.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{metrics.map(metric => <DashboardMetric key={metric.label} {...metric} />)}</div></section>
    </>}
    <section aria-labelledby="dashboard-links"><div className="mb-4"><h2 id="dashboard-links" className="text-xl font-bold text-[#0b2545]">Manage your property</h2><p className="mt-1 text-sm text-slate-600">Open your boarding house pages.</p></div><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {landlord ? <><DashboardLink to="/property" tone="teal" icon={Building2} title="Boarding house" description="Details and house rules" /><DashboardLink to="/rooms" tone="blue" icon={DoorOpen} title="Rooms" description="Capacity and room photos" /><DashboardLink to="/tenants" tone="violet" icon={Users} title="Tenants" description="Invitations and assignments" /><DashboardLink to="/applications" tone="ocean" icon={ClipboardList} title="Applications" description="Review room requests" /></> : <DashboardLink to="/my-room" tone="teal" icon={DoorOpen} title="My room" description="Room and house rules" />}
      <DashboardLink to="/billing" tone="ocean" icon={Receipt} title="Billing & Payments" description="Bills, payments, and history" /><DashboardLink to="/maintenance" tone="blue" icon={Wrench} title="Maintenance" description="Repair requests" /><DashboardLink to="/announcements" tone="violet" icon={Bell} title="Announcements" description="Property notices" />
    </div></section>
    {!loading && overview && finance && landlord && <OccupancyChart overview={overview} />}
  </div>;
}
