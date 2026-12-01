import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { SectionCard } from './AppUI';
import { Field, Notice, inputClass, buttonClass, secondaryClass } from './RecordForm';
import { errorMessage } from '../services/records';

export default function TenantConnections({ rooms = [], view = null, onUpdate }) {
  const { user } = useAuth();
  const owner = user.role === 'landlord';
  const [requests, setRequests] = useState([]);
  const [past, setPast] = useState([]);
  const [code, setCode] = useState('');
  const [selection, setSelection] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('pending');
  useEffect(() => {
    Promise.all([api.get('/connections'), owner ? api.get('/connections/code') : Promise.resolve(null), owner ? api.get('/connections/past') : Promise.resolve(null)])
      .then(([a,b,c]) => { setRequests(a.data); if(b)setCode(b.data.code || ''); if(c)setPast(c.data); })
      .catch(e=>setError(errorMessage(e))).finally(()=>setLoading(false));
  },[owner]);
  async function send(path, body) {
    setBusy(true);setError('');setMessage('');
    try { const {data}=await api.post(path,body); if(data.code)setCode(data.code); setMessage(data.message || 'New code created. Share it with your tenant.');setRequests((await api.get('/connections')).data);setSelection(null);onUpdate?.(); }
    catch(e){setError(errorMessage(e));}finally{setBusy(false);}
  }
  const shown = owner ? requests.filter(r=>r.status==='pending') : requests;
  const selectedView = view || tab;
  return <div className="space-y-5"><Notice error={error} message={message}/>{selectedView !== 'past' && <SectionCard title={owner?'Boarding house join code':'Join a boarding house'} description={owner?'Share this code with a registered tenant. You review each request before offering a room.':'Get the code from your landlord. Your name and profile photo will be shared with that landlord.'}>
    {loading ? <p role="status">Loading requests…</p> : owner ? <div className="flex flex-wrap items-center gap-4"><code className="break-all rounded-xl bg-brand-50 p-4 text-lg font-bold text-brand-800">{code || 'No code created yet'}</code><button disabled={busy} className={buttonClass} onClick={()=>send('/connections/code',{})}>{code?'Replace join code':'Create join code'}</button><p className="text-xs text-slate-500">Replacing the code stops new requests using the old code. Existing requests remain.</p></div> : <form className="space-y-4" onSubmit={e=>{e.preventDefault();send('/connections',{code});}}><Field label="Boarding house code" maxLength={16} required value={code} onChange={e=>setCode(e.target.value)} /><button disabled={busy} className={buttonClass}>Send join request</button></form>}
  </SectionCard>}
  {!view && <div className="flex flex-wrap gap-3" aria-label="Tenant records">{owner && ['pending','past'].map(t=><button key={t} type="button" aria-pressed={tab===t} className={tab===t?buttonClass:secondaryClass} onClick={()=>setTab(t)}>{t==='pending'?'Pending Requests':'Past Tenants'}</button>)}</div>}
  <SectionCard title={owner && selectedView==='past'?'Past tenants':owner?'Join requests':'My join requests'} description={owner && selectedView==='past'?'People who previously lived in your boarding house.':owner?'Registered tenants who asked to join your boarding house.':undefined}>
    {owner && selectedView==='past' ? past.length ? <div className="grid gap-4 lg:grid-cols-2">{past.map(p=><Person key={p.id} person={p}><p className="mt-3 text-sm text-slate-600">Room {p.room_number} · Moved out {p.move_out_date}</p></Person>)}</div> : <p className="text-sm text-slate-500">No past tenants.</p> : shown.length ? <div className="grid gap-4 lg:grid-cols-2">{shown.map(r=><Person key={r.id} person={r}><p className="mt-3 text-sm capitalize text-slate-600">{r.property_name} · {r.status}</p>{owner && <div className="mt-4 flex flex-wrap gap-3"><button disabled={busy} className={buttonClass} onClick={()=>setSelection({id:r.id,room_id:'',move_in_date:'',agreed_rent:''})}>Choose room</button><button disabled={busy} className={secondaryClass} onClick={()=>send('/connections/'+r.id+'/respond',{action:'declined'})}>Decline</button></div>}</Person>)}</div> : <p className="text-sm text-slate-500">No pending requests.</p>}
    {selection && <form className="mt-5 space-y-4 rounded-xl bg-slate-50 p-4" onSubmit={e=>{e.preventDefault();send('/connections/'+selection.id+'/respond',{...selection,action:'approved'});}}><fieldset disabled={busy} className="space-y-4"><label className="block text-sm font-medium">Room<select required className={inputClass} value={selection.room_id} onChange={e=>{const room=rooms.find(r=>String(r.id)===e.target.value);setSelection({...selection,room_id:e.target.value,agreed_rent:room?.monthly_rent ?? ''});}}><option value="">Choose a room</option>{rooms.filter(r=>r.occupied<r.capacity).map(r=><option key={r.id} value={r.id}>{r.room_number}</option>)}</select></label><Field required label="Move-in date" type="date" value={selection.move_in_date} onChange={e=>setSelection({...selection,move_in_date:e.target.value})}/><Field required label="Agreed monthly rent (PHP)" type="number" min="0" step="0.01" value={selection.agreed_rent} onChange={e=>setSelection({...selection,agreed_rent:e.target.value})}/><p className="text-sm text-slate-600">The tenant confirms the room and rent before the assignment becomes active.</p><button className={buttonClass}>Approve and offer room</button><button type="button" className={secondaryClass} onClick={()=>setSelection(null)}>Cancel</button></fieldset></form>}
  </SectionCard></div>;
}
function Person({person,children}) {
  return <article className="rounded-2xl border border-brand-100 bg-gradient-to-br from-[#f0faf7] to-white p-5 shadow-sm"><div className="flex items-center gap-3">{person.photo?<img src={person.photo} alt="" className="h-14 w-14 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"/>:<span aria-hidden="true" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-700 text-lg font-bold text-white">{person.full_name.trim().charAt(0).toUpperCase()}</span>}<div className="min-w-0"><h3 className="break-words font-bold text-[#0b2545]">{person.full_name}</h3><p className="break-all text-sm text-slate-600">{person.email || `@${person.username}`}</p></div></div>{children}</article>;
}
