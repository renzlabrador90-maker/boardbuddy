import { useEffect, useState } from 'react';
import api from '../services/api';
import { PageHeader, SectionCard } from '../components/AppUI';
import { Field, PhotoInput, Notice, inputClass, buttonClass } from '../components/RecordForm';
import { errorMessage } from '../services/records';
export default function PropertyPage() {
  const [form,setForm]=useState({name:'',address:'',phone:'',house_rules:'',photo:null});
  const [loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  useEffect(() => { let active=true; api.get('/property').then(({data}) => {if(active && data) setForm(data);}).catch(e=>{if(active)setError(errorMessage(e));}).finally(()=>{if(active)setLoading(false);}); return ()=>{active=false;}; },[]);
  const change=(key,value)=>setForm(f=>({...f,[key]:value}));
  async function save(e) { e.preventDefault(); setBusy(true);setError('');setMessage('');try {await api.put('/property',form);setMessage('Boarding house details saved.');}catch(e){setError(errorMessage(e));}finally{setBusy(false);} }
  return <div><PageHeader eyebrow="Property" title="Boarding House Rules" description="Add the details your tenants need to know." /><Notice error={error} message={message} />{loading ? <p role="status">Loading property details…</p> : <SectionCard title="Your boarding house" description="Manage one boarding house and its rooms from this account."><form onSubmit={save}><fieldset disabled={busy} className="grid gap-5 sm:grid-cols-2"><Field label="Boarding house name" required maxLength={150} value={form.name} onChange={e=>change('name',e.target.value)} /><Field label="Contact number" maxLength={30} value={form.phone} onChange={e=>change('phone',e.target.value)} /><div className="sm:col-span-2"><Field label="Address" required maxLength={500} value={form.address} onChange={e=>change('address',e.target.value)} /></div><label className="text-sm font-medium text-slate-700 sm:col-span-2">House rules<textarea className={inputClass} rows={5} maxLength={10000} value={form.house_rules || ''} onChange={e=>change('house_rules',e.target.value)} /></label><PhotoInput label="Boarding house photo" value={form.photo} onChange={v=>change('photo',v)} onError={setError} disabled={busy} /><div className="sm:col-span-2"><button className={buttonClass}>{busy?'Saving…':'Save property details'}</button></div></fieldset></form></SectionCard>}</div>;
}
