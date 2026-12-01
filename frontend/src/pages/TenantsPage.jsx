import { useEffect, useState } from 'react';
import { CalendarDays, Clock3, DoorOpen, History, Phone, RefreshCw, UserRound, Users } from 'lucide-react';
import TenantConnections from '../components/TenantConnections';
import api from '../services/api';
import { PageBanner, SectionCard, EmptySection } from '../components/AppUI';
import { Field, Notice, inputClass, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

const emptyInvite = { recipient: '', room_id: '', move_in_date: '', agreed_rent: '' };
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

  return <div className="space-y-6">
    <PageBanner eyebrow="Property" title="Tenants" description="Manage current tenants, new requests, and past tenants in one place." action={<button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50" disabled={loading || busy} onClick={async () => { setError(''); setLoading(true); try { await load(); setRefreshKey(value => value + 1); } catch (e) { setError(errorMessage(e)); } finally { setLoading(false); } }}><RefreshCw size={16} aria-hidden="true" />Refresh</button>} />
    <Notice error={error} message={message} />
    {loading ? <p role="status" className="text-sm text-slate-600">Loading tenants…</p> : <div className="space-y-6">
      <nav aria-label="Tenant sections" className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {tabs.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-current={tab === id ? 'page' : undefined} onClick={() => { setTab(id); setMove(null); setError(''); setMessage(''); }} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${tab === id ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-brand-50 hover:text-brand-800'}`}><Icon size={17} aria-hidden="true" />{label}{id === 'current' && <span className={`rounded-full px-2 py-0.5 text-xs ${tab === id ? 'bg-white/20' : 'bg-brand-50 text-brand-800'}`}>{data.tenants.length}</span>}</button>)}
      </nav>

      {tab === 'current' && <SectionCard title="Current tenants" description="Registered tenants with an active room assignment.">
        {!data.tenants.length ? <EmptySection icon={Users} title="No current tenants" description="Tenants appear here after they accept a room invitation." /> : <div className="grid gap-4 lg:grid-cols-2">{data.tenants.map(tenant => <article key={tenant.id} className="rounded-2xl border border-brand-100 bg-gradient-to-br from-[#f0faf7] to-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><Avatar person={tenant} /><div className="min-w-0"><h3 className="break-words font-bold text-[#0b2545]">{tenant.full_name}</h3><p className="mt-1 flex items-center gap-1.5 text-sm font-medium text-brand-800"><DoorOpen size={15} aria-hidden="true" />Room {tenant.room_number}</p></div></div><span className="rounded-full bg-brand-100 px-2.5 py-1 text-xs font-semibold text-brand-800">Current</span></div>
          <div className="mt-4 space-y-2 border-t border-brand-100 pt-4 text-sm text-slate-600"><p className="flex items-start gap-2 break-all"><UserRound size={16} className="mt-0.5 shrink-0" aria-hidden="true" />{tenant.email || `@${tenant.username}`}</p>{tenant.phone && <p className="flex items-center gap-2"><Phone size={16} aria-hidden="true" />{tenant.phone}</p>}<p className="flex items-center gap-2"><CalendarDays size={16} aria-hidden="true" />Moved in {tenant.move_in_date}</p><p className="font-medium text-slate-800">Agreed rent: {pesos(tenant.agreed_rent)} / month</p></div>
          <button type="button" disabled={busy} className={`${secondaryClass} mt-4 bg-white`} onClick={() => setMove({ id: tenant.id, full_name: tenant.full_name, date: '' })}>Record move-out</button>
        </article>)}</div>}
        {move && <form className="mt-5 space-y-3 rounded-xl border border-brand-100 bg-brand-50 p-4" onSubmit={async event => { event.preventDefault(); if (await action(`/tenants/${move.id}/move-out`, { move_out_date: move.date }, 'Move-out recorded.')) setMove(null); }}><p className="font-semibold text-[#0b2545]">Move-out for {move.full_name}</p><Field label="Move-out date" type="date" required value={move.date} onChange={event => setMove({ ...move, date: event.target.value })} /><p className="text-sm text-slate-600">Saving ends this room assignment and frees the space immediately.</p><div className="flex flex-wrap gap-3"><button disabled={busy} className={buttonClass}>Confirm move-out</button><button type="button" disabled={busy} className={secondaryClass} onClick={() => setMove(null)}>Cancel</button></div></form>}
      </SectionCard>}

      {tab === 'pending' && <>
        <TenantConnections key={refreshKey} rooms={rooms} view="pending" onUpdate={() => load().catch(e => setError(errorMessage(e)))} />
        <SectionCard title="Invite a tenant" description="Use a registered tenant’s username or an email address. The invitation appears in their BoardBuddy account when they sign in."><form onSubmit={invite}><fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2"><Field label="Tenant username or email" type="text" required maxLength={255} value={form.recipient} onChange={event => setForm({ ...form, recipient: event.target.value })} /><label className="text-sm font-medium text-slate-700">Room<select className={inputClass} required value={form.room_id} onChange={event => { const room = rooms.find(item => String(item.id) === event.target.value); setForm({ ...form, room_id: event.target.value, agreed_rent: room?.monthly_rent || '' }); }}><option value="">Choose a room</option>{rooms.filter(room => room.occupied < room.capacity).map(room => <option key={room.id} value={room.id}>{room.room_number} · {room.capacity - room.occupied} available</option>)}</select></label><Field label="Move-in date" type="date" required value={form.move_in_date} onChange={event => setForm({ ...form, move_in_date: event.target.value })} /><Field label="Agreed monthly rent (PHP)" type="number" min="0" max="99999999.99" step="0.01" required value={form.agreed_rent} onChange={event => setForm({ ...form, agreed_rent: event.target.value })} /><div><button className={buttonClass}>{busy ? 'Saving…' : 'Create invitation'}</button></div></fieldset></form></SectionCard>
        <SectionCard title="Pending invitations" description="Invitations waiting for the tenant to accept.">{!data.invitations.length ? <EmptySection icon={Clock3} title="No pending invitations" description="New invitations will appear here until the tenant accepts them." /> : <div className="space-y-3">{data.invitations.map(invitation => <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4"><div><p className="break-all font-semibold text-slate-900">{invitation.username ? `@${invitation.username}` : invitation.email}</p><p className="mt-1 text-sm text-slate-600">Room {invitation.room_number} · Move-in {invitation.move_in_date}</p></div><button type="button" disabled={busy} className={`${secondaryClass} bg-white`} onClick={() => action(`/invitations/${invitation.id}/cancel`, {}, 'Invitation cancelled.')}>Cancel invitation</button></div>)}</div>}</SectionCard>
      </>}

      {tab === 'past' && <TenantConnections key={refreshKey} view="past" />}
    </div>}
  </div>;
}

function Avatar({ person }) {
  return person.photo ? <img src={person.photo} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm" /> : <span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-700 text-lg font-bold text-white">{person.full_name.trim().charAt(0).toUpperCase()}</span>;
}
