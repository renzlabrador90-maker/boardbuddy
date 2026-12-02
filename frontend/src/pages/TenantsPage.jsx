import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, DoorOpen, History, Phone, RefreshCw, UserRound, Users } from 'lucide-react';
import TenantConnections from '../components/TenantConnections';
import api from '../services/api';
import { PageBanner, SectionCard, EmptySection } from '../components/AppUI';
import { Field, Notice, inputClass, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

const emptyInvite = { recipient: '', room_id: '', move_in_date: '' };
const tabs = [
  { id: 'current', label: 'Current tenants', icon: Users },
  { id: 'pending', label: 'Pending', icon: Clock3 },
  { id: 'past', label: 'Past tenants', icon: History },
];

export default function TenantsPage() {
  const [data, setData] = useState({ tenants: [], invitations: [] });
  const [rooms, setRooms] = useState([]);
  const [tab, setTab] = useState('current');
  const [refreshKey, setRefreshKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [form, setForm] = useState(emptyInvite);
  const [move, setMove] = useState(null);

  async function load() {
    const [tenants, availableRooms] = await Promise.all([api.get('/tenants'), api.get('/rooms')]);
    setData(tenants.data);
    setRooms(availableRooms.data);
  }

  useEffect(() => {
    Promise.all([api.get('/tenants'), api.get('/rooms')])
      .then(([tenants, availableRooms]) => { setData(tenants.data); setRooms(availableRooms.data); })
      .catch(e => setError(errorMessage(e)))
      .finally(() => setLoading(false));
  }, []);

  async function action(path, body, success) {
    setBusy(true); setError(''); setMessage('');
    try {
      await api.post(path, body);
      await load();
      setMessage(success);
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally { setBusy(false); }
  }

  async function invite(event) {
    event.preventDefault();
    if (await action('/invitations', form, 'Invitation created. Ask the tenant to open their Profile page.')) setForm(emptyInvite);
  }

  const selectedRoom = rooms.find(room => String(room.id) === String(form.room_id));

  return <div className="space-y-6">
    <PageBanner eyebrow="Property" title="Tenants" description="Manage current tenants, new requests, and past tenants in one place." action={<button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50" disabled={loading || busy} onClick={async () => { setError(''); setLoading(true); try { await load(); setRefreshKey(value => value + 1); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }}><RefreshCw size={16} aria-hidden="true" />Refresh</button>} />
    <Notice error={error} message={message} />
    {loading ? <p role="status" className="text-sm text-slate-600">Loading tenants…</p> : <div className="space-y-6">
      <nav aria-label="Tenant sections" className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setMove(null); setError(''); setMessage(''); }} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${tab === id ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'}`}><Icon size={17} aria-hidden="true" />{label}{id === 'current' && <span className={`rounded-full px-2 py-0.5 text-xs ${tab === id ? 'bg-white/20' : 'bg-brand-50 text-brand-800'}`}>{data.tenants.length}</span>}</button>)}
      </nav>

      {tab === 'current' && <SectionCard title="Current tenants" description="Registered tenants with an active room assignment.">
        {!data.tenants.length ? <EmptySection icon={Users} title="No current tenants" description="Tenants appear here after they accept a room invitation." /> : <div className="grid gap-4 lg:grid-cols-2">{data.tenants.map(tenant => <article key={tenant.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_22px_rgba(11,37,69,0.07)]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-brand-100 bg-gradient-to-r from-[#e9f7f3] to-[#f7fbfa] p-5">
            <div className="flex min-w-0 items-center gap-4"><Avatar person={tenant} /><div className="min-w-0"><h3 className="break-words text-lg font-bold text-[#0b2545]">{tenant.full_name}</h3><p className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-sm font-semibold text-brand-800"><DoorOpen size={15} aria-hidden="true" />Room {tenant.room_number}</p></div></div>
            <span className="rounded-full bg-brand-700 px-3 py-1 text-xs font-semibold text-white">Current</span>
          </div>
          <div className="grid gap-4 p-5 text-sm sm:grid-cols-2">
            <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Contact</p><p className="mt-2 flex items-start gap-2 break-all font-medium text-slate-800"><UserRound size={17} className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />{tenant.email || `@${tenant.username}`}</p>{tenant.phone && <p className="mt-2 flex items-center gap-2 text-slate-700"><Phone size={17} className="shrink-0 text-brand-700" aria-hidden="true" />{tenant.phone}</p>}</div>
            <div><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Move-in date</p><p className="mt-2 flex items-center gap-2 font-medium text-slate-800"><CalendarDays size={17} className="text-brand-700" aria-hidden="true" />{tenant.move_in_date}</p></div>
          </div>
          <div className="mx-5 rounded-xl bg-[#eaf7f4] px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-brand-800">Agreed monthly rent</p><p className="mt-1 text-xl font-bold text-[#0b4350]">{pesos(tenant.agreed_rent)}</p></div>
          <div className="mt-4 flex justify-end border-t border-slate-100 px-5 py-4"><button type="button" disabled={busy} className={`${secondaryClass} min-h-11 bg-white font-semibold`} onClick={() => setMove({ id: tenant.id, full_name: tenant.full_name, date: '' })}>Record move-out</button></div>
        </article>)}</div>}
        {move && <form className="mt-5 space-y-3 rounded-xl border border-brand-100 bg-brand-50 p-4" onSubmit={async event => { event.preventDefault(); if (await action(`/tenants/${move.id}/move-out`, { move_out_date: move.date }, 'Move-out recorded.')) setMove(null); }}><p className="font-semibold text-[#0b2545]">Move-out for {move.full_name}</p><Field label="Move-out date" type="date" required value={move.date} onChange={event => setMove({ ...move, date: event.target.value })} /><p className="text-sm text-slate-600">Saving ends this room assignment and frees the space immediately.</p><div className="flex flex-wrap gap-3"><button disabled={busy} className={buttonClass}>Confirm move-out</button><button type="button" disabled={busy} className={secondaryClass} onClick={() => setMove(null)}>Cancel</button></div></form>}
      </SectionCard>}

      {tab === 'pending' && <>
        <TenantConnections key={refreshKey} rooms={rooms} view="pending" onUpdate={() => load().catch(e => setError(errorMessage(e)))} />
        <SectionCard title="Invite a tenant" description="Use a registered tenant’s username or an email address. The invitation appears in their BoardBuddy account when they sign in."><form onSubmit={invite} className="mx-auto max-w-4xl"><fieldset disabled={busy} className="grid gap-5 rounded-2xl border border-brand-100 bg-gradient-to-br from-[#f5fbf9] to-white p-5 sm:grid-cols-2 sm:p-6"><div><Field label="Tenant username or email" type="text" required maxLength={255} value={form.recipient} onChange={event => setForm({ ...form, recipient: event.target.value })} /><TenantMatch recipient={form.recipient} /></div><label className="text-sm font-medium text-slate-700">Room<select className={inputClass} required value={form.room_id} onChange={event => { setForm({ ...form, room_id: event.target.value }); }}><option value="">Choose a room</option>{rooms.filter(room => Number(room.occupied) + Number(room.reserved || 0) < Number(room.capacity)).map(room => <option key={room.id} value={room.id}>{room.room_number} · {room.capacity - room.occupied - Number(room.reserved || 0)} available</option>)}</select></label><Field label="Move-in date" type="date" required value={form.move_in_date} onChange={event => setForm({ ...form, move_in_date: event.target.value })} /><div className="rounded-xl border border-brand-100 bg-white px-4 py-3"><p className="text-sm font-medium text-slate-700">Agreed monthly rent (PHP)</p><p className="mt-1 text-xl font-bold text-[#0b4350]">{selectedRoom ? pesos(selectedRoom.monthly_rent) : 'Select a room first'}</p><p className="mt-1 text-xs text-slate-500">This matches the selected room’s saved monthly rent.</p></div><div className="sm:col-span-2"><button className={`${buttonClass} min-h-11 px-6`}>{busy ? 'Saving…' : 'Create invitation'}</button></div></fieldset></form></SectionCard>
        <SectionCard title="Pending invitations" description="Invitations waiting for the tenant to accept.">{!data.invitations.length ? <div className="flex items-center gap-4 rounded-2xl border border-dashed border-brand-200 bg-[#f6fbf9] p-5"><span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-brand-100 text-brand-800"><Clock3 size={23} aria-hidden="true" /></span><div><p className="font-bold text-[#0b2545]">No pending invitations</p><p className="mt-1 text-sm text-slate-600">New invitations will appear here until the tenant accepts them.</p></div></div> : <div className="grid gap-3 lg:grid-cols-2">{data.invitations.map(invitation => <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-gradient-to-br from-[#f1faf7] to-white p-5 shadow-sm"><div className="flex min-w-0 items-center gap-3"><InvitationAvatar photo={invitation.photo} /><div className="min-w-0"><p className="break-all font-bold text-[#0b2545]">{invitation.username ? `@${invitation.username}` : invitation.email}</p><p className="mt-1 text-sm font-medium text-brand-800">Room {invitation.room_number}</p><p className="mt-1 text-sm text-slate-600">Move-in {invitation.move_in_date}</p></div></div><button type="button" disabled={busy} className={`${secondaryClass} min-h-11 bg-white font-semibold`} onClick={() => action(`/invitations/${invitation.id}/cancel`, {}, 'Invitation cancelled.')}>Cancel invitation</button></div>)}</div>}</SectionCard>
      </>}

      {tab === 'past' && <TenantConnections key={refreshKey} view="past" />}
    </div>}
  </div>;
}

function Avatar({ person }) {
  return person.photo ? <img src={person.photo} alt="" className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm" /> : <span aria-hidden="true" className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-brand-700 text-xl font-bold text-white">{person.full_name.trim().charAt(0).toUpperCase()}</span>;
}

function InvitationAvatar({ photo }) {
  return photo ? <img src={photo} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm" /> : <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-brand-100 text-brand-700" aria-hidden="true"><UserRound size={20} /></span>;
}

function TenantMatch({ recipient }) {
  const [result, setResult] = useState(null);
  const entered = recipient.trim().toLowerCase();
  const isUsername = !entered.includes('@') || entered.startsWith('@');
  const username = entered.replace(/^@/, '');
  const validUsername = isUsername && /^[a-z0-9_]{3,30}$/.test(username);

  useEffect(() => {
    if (!validUsername) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      api.get('/tenant-lookup', { params: { username }, signal: controller.signal })
        .then(({ data }) => setResult({ username, tenant: data }))
        .catch(error => {
          if (!controller.signal.aborted) setResult({ username, error: error.response?.status === 404 ? 'No registered tenant has this username.' : 'Unable to check this username right now.' });
        });
    }, 400);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [username, validUsername]);

  if (!entered) return <p className="mt-2 text-xs text-slate-500">Ask the tenant for the username shown on their Profile page. An email address also works.</p>;
  if (!isUsername) return <p className="mt-2 text-xs text-slate-500">Email invitations can be sent without a BoardBuddy account.</p>;
  if (!validUsername) return <p className="mt-2 text-xs text-slate-500">Enter the tenant’s exact username, with or without @.</p>;
  if (result?.username !== username) return <p role="status" className="mt-2 text-xs text-slate-500">Checking username…</p>;
  if (result.error) return <p role="status" className="mt-2 text-xs text-amber-700">{result.error}</p>;
  return <div role="status" className="mt-2 flex items-center gap-2 rounded-xl border border-brand-100 bg-brand-50 p-2.5">
    {result.tenant.photo ? <img src={result.tenant.photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-white" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white text-brand-700"><UserRound size={18} aria-hidden="true" /></span>}
    <p className="text-sm font-semibold text-brand-800">@{result.tenant.username} · Tenant account found</p>
  </div>;
}
