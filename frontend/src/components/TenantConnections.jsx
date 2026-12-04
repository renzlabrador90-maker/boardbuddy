import { useEffect, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { SectionCard } from './AppUI';
import { Field, Notice, inputClass, buttonClass, secondaryClass } from './RecordForm';
import { errorMessage, pesos } from '../services/records';

export default function TenantConnections({ rooms = [], view = null, onUpdate }) {
  const { user } = useAuth();
  const owner = user.role === 'landlord';
  const [requests, setRequests] = useState([]);
  const [past, setPast] = useState([]);
  const [selection, setSelection] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('pending');
  useEffect(() => {
    Promise.all([api.get('/connections'), owner ? api.get('/connections/past') : Promise.resolve(null)])
      .then(([a,b]) => { setRequests(a.data); if(b)setPast(b.data); })
      .catch(e=>setError(errorMessage(e))).finally(()=>setLoading(false));
  },[owner]);
  async function send(path, body) {
    setBusy(true);setError('');setMessage('');
    try { const {data}=await api.post(path,body); setMessage(data.message);setRequests((await api.get('/connections')).data);setSelection(null);onUpdate?.(); }
    catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  }
  async function changePast(method, id, details) {
    setBusy(true);setError('');setMessage('');
    try {
      const {data}=await api({method,url:`/connections/past/${id}`,data:details});
      setPast((await api.get('/connections/past')).data);
      setMessage(data.message);
      onUpdate?.();
      return true;
    } catch(e) { setError(errorMessage(e));return false; }
    finally { setBusy(false); }
  }
  const shown = owner ? requests.filter(r=>r.status==='pending') : requests;
  const selectedRoom = rooms.find(room => String(room.id) === String(selection?.room_id));
  const selectedView = view || tab;
  if (!loading && !error && !message && selectedView !== 'past' && shown.length === 0) return null;
  return <div className="space-y-5"><Notice error={error} message={message}/>
  {!view && <div className="flex flex-wrap gap-3" aria-label="Tenant records">{owner && ['pending','past'].map(t=><button key={t} type="button" aria-pressed={tab===t} className={tab===t?buttonClass:secondaryClass} onClick={()=>setTab(t)}>{t==='pending'?'Pending Requests':'Past Tenants'}</button>)}</div>}
  <SectionCard title={owner && selectedView==='past'?'Past tenants':owner?'Earlier join requests':'My earlier join requests'} description={owner && selectedView==='past'?'People who previously lived in your boarding house.':owner?'You can still review requests sent before the join code was removed.':'Requests sent before the join code was removed.'}>
    {loading ? <p role="status" className="text-sm text-slate-500">Loading requests…</p> : owner && selectedView==='past' ? past.length ? <div className="grid gap-4 lg:grid-cols-2">{past.map(p=><PastTenantCard key={p.id} person={p} busy={busy} onChange={changePast} />)}</div> : <p className="text-sm text-slate-500">No past tenants.</p> : shown.length ? <div className="grid gap-4 lg:grid-cols-2">{shown.map(r=><Person key={r.id} person={r}><p className="mt-3 text-sm capitalize text-slate-600">{r.property_name} · {r.status}</p>{owner && <div className="mt-4 flex flex-wrap gap-3"><button disabled={busy} className={buttonClass} onClick={()=>setSelection({id:r.id,room_id:'',move_in_date:''})}>Choose room</button><button disabled={busy} className={secondaryClass} onClick={()=>send('/connections/'+r.id+'/respond',{action:'declined'})}>Decline</button></div>}</Person>)}</div> : <p className="text-sm text-slate-500">No pending requests.</p>}
    {selection && <form className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4" onSubmit={e=>{e.preventDefault();send('/connections/'+selection.id+'/respond',{...selection,action:'approved'});}}><fieldset disabled={busy} className="space-y-4"><label className="block text-sm font-medium">Room<select required className={inputClass} value={selection.room_id} onChange={e=>{setSelection({...selection,room_id:e.target.value});}}><option value="">Choose a room</option>{rooms.filter(r=>Number(r.occupied)+Number(r.reserved||0)<Number(r.capacity)).map(r=><option key={r.id} value={r.id}>{r.room_number}</option>)}</select></label><Field required label="Move-in date" type="date" value={selection.move_in_date} onChange={e=>setSelection({...selection,move_in_date:e.target.value})}/><Field label="Agreed monthly rent (PHP)" type="text" readOnly value={selectedRoom?.monthly_rent || ''} placeholder="Select a room first" className={`${inputClass} bg-brand-50 font-semibold`}/><p className="text-sm text-slate-600">The tenant confirms the room and rent before the assignment becomes active.</p><button className={buttonClass}>Approve and offer room</button><button type="button" className={secondaryClass} onClick={()=>setSelection(null)}>Cancel</button></fieldset></form>}
  </SectionCard></div>;
}
function Person({person,children}) {
  return <article className="rounded-2xl border border-brand-100 bg-gradient-to-br from-[#f0faf7] to-white p-5 shadow-sm"><div className="flex items-center gap-3">{person.photo?<img src={person.photo} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"/>:<span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-700 text-lg font-bold text-white">{person.full_name.trim().charAt(0).toUpperCase()}</span>}<div className="min-w-0"><h3 className="break-words font-bold text-[#0b2545]">{person.full_name}</h3><p className="break-all text-sm text-slate-600">{person.email || `@${person.username}`}</p></div></div>{children}</article>;
}

function PastTenantCard({ person, busy, onChange }) {
  const [edit, setEdit] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  return <Person person={person}>
    <div className="mt-4 space-y-1 text-sm text-slate-600">
      <p>Room {person.room_number} · Moved out {person.move_out_date}</p>
      <p>Moved in {person.move_in_date} · Agreed rent {person.agreed_rent == null ? 'Not recorded' : `${pesos(person.agreed_rent)} / month`}</p>
    </div>
    <div className="mt-4 flex flex-wrap gap-3 border-t border-brand-100 pt-4">
      <button type="button" disabled={busy} className={`${buttonClass} inline-flex min-h-11 items-center justify-center gap-2 px-5 shadow-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`} onClick={() => { setEdit({move_in_date:person.move_in_date,move_out_date:person.move_out_date,agreed_rent:person.agreed_rent ?? ''});setConfirmDelete(false); }}><Pencil size={16} aria-hidden="true" />Edit</button>
      <button type="button" disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50" onClick={() => { setConfirmDelete(true);setEdit(null); }}><Trash2 size={16} aria-hidden="true" />Delete</button>
    </div>
    {edit && <form className="mt-4 rounded-xl border border-brand-100 bg-white p-4" onSubmit={async event => { event.preventDefault(); if(await onChange('put',person.id,edit)) setEdit(null); }}>
      <fieldset disabled={busy} className="space-y-3"><Field label="Move-in date" type="date" required value={edit.move_in_date} onChange={event => setEdit({...edit,move_in_date:event.target.value})} /><Field label="Move-out date" type="date" required value={edit.move_out_date} onChange={event => setEdit({...edit,move_out_date:event.target.value})} /><Field label="Agreed monthly rent (PHP)" type="number" min="0" max="99999999.99" step="0.01" required value={edit.agreed_rent} onChange={event => setEdit({...edit,agreed_rent:event.target.value})} /><div className="flex flex-wrap gap-3"><button className={`${buttonClass} min-h-11 px-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>Save changes</button><button type="button" className={`${secondaryClass} min-h-11 px-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`} onClick={() => setEdit(null)}>Cancel</button></div></fieldset>
    </form>}
    {confirmDelete && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"><p>Delete this past stay for {person.full_name}? Their account will stay. Stays with bills or maintenance cannot be deleted.</p><div className="mt-3 flex flex-wrap gap-3"><button type="button" disabled={busy} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50" onClick={() => onChange('delete',person.id)}><Trash2 size={16} aria-hidden="true" />Delete record</button><button type="button" disabled={busy} className={`${secondaryClass} min-h-11 px-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`} onClick={() => setConfirmDelete(false)}>Cancel</button></div></div>}
  </Person>;
}
