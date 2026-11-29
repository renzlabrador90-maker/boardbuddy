import { useEffect, useState } from 'react';
import { CircleCheck, Clock3, ClipboardList, RefreshCw, Send, Wrench } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, PageHeader, SectionCard } from '../components/AppUI';
import { Field, Notice, buttonClass, inputClass, secondaryClass } from '../components/RecordForm';
import StatusBadge from '../components/StatusBadge';
import { errorMessage } from '../services/records';

const categories = ['Plumbing', 'Electrical', 'Furniture', 'Appliance', 'Other'];
const statuses = ['All', 'Pending', 'In Progress', 'Completed'];
const blankForm = { title: '', category: 'Plumbing', urgency: 'Normal', description: '' };
const countStyles = ['from-[#e5effb] to-[#f5f9fe] text-[#17466a]', 'from-[#e1f2f4] to-[#f3fafb] text-[#0b5c6b]', 'from-[#def4eb] to-[#f3fbf6] text-brand-800'];
const dateLabel = value => new Date(value).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });

export default function MaintenancePage() {
  const { user } = useAuth();
  const landlord = user.role === 'landlord';
  const [requests, setRequests] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api.get('/maintenance'), landlord ? Promise.resolve(null) : api.get('/tenancy')])
      .then(([records, tenancy]) => { if (active) { setRequests(records.data.requests); setAssignment(tenancy?.data.assignment || null); } })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [landlord, attempt]);

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.post('/maintenance', form);
      setForm(blankForm); setMessage(data.message);
      setRequests((await api.get('/maintenance')).data.requests);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function changeStatus(id, status) {
    setBusyId(id); setError(''); setMessage('');
    try {
      const { data } = await api.patch(`/maintenance/${id}/status`, { status });
      setRequests((await api.get('/maintenance')).data.requests); setMessage(data.message);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusyId(null); }
  }

  const visible = requests.filter(request => filter === 'All' || request.status === filter);
  return <div className="space-y-6">
    <div className="flex flex-wrap items-start justify-between gap-3"><PageHeader eyebrow="Services" title="Maintenance" description={landlord ? 'Review repair requests from tenants and update their progress.' : 'Report room issues and follow the progress of your requests.'} /><button type="button" className={secondaryClass} disabled={loading || busy || busyId !== null} onClick={() => { setError(''); setLoading(true); setAttempt(n => n + 1); }}><RefreshCw size={16} className="mr-2 inline" aria-hidden="true" />Refresh</button></div>
    <Notice error={error} message={message} />
    <div className="grid gap-4 sm:grid-cols-3">{[{ label: 'Pending', icon: ClipboardList }, { label: 'In Progress', icon: Clock3 }, { label: 'Completed', icon: CircleCheck }].map(({ label, icon: Icon }, index) => <div key={label} className={`rounded-2xl border border-white bg-gradient-to-br p-5 shadow-sm ${countStyles[index]}`}><div className="flex items-start justify-between gap-3"><p className="text-sm font-semibold">{label}</p><Icon size={22} aria-hidden="true" /></div><p className="mt-3 text-3xl font-bold">{loading ? '—' : requests.filter(request => request.status === label).length}</p><p className="mt-1 text-xs opacity-80">{label === 'Pending' ? 'Waiting for review' : label === 'In Progress' ? 'Work being handled' : 'Finished requests'}</p></div>)}</div>
    {!landlord && <SectionCard title="Send a maintenance request" description="Tell your landlord what needs fixing in your room.">
      {!assignment ? <p className="mb-4 rounded-xl bg-sky-50 p-4 text-sm text-sky-900">You need an assigned room before you can send a request. Your earlier requests will still appear below.</p> : <p className="mb-4 text-sm text-slate-600">Your request will go to the landlord of Room {assignment.room_number}.</p>}
      <form onSubmit={submit}><fieldset disabled={loading || busy || !assignment} className="grid gap-4 sm:grid-cols-2">
        <Field label="Issue title" required maxLength={150} placeholder="Example: Leaking faucet" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <label className="block text-sm font-medium text-slate-700">Issue type<select className={inputClass} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label className="block text-sm font-medium text-slate-700">Urgency<select className={inputClass} value={form.urgency} onChange={e => setForm({ ...form, urgency: e.target.value })}><option>Normal</option><option>Urgent</option></select></label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">What happened?<textarea required maxLength={5000} rows={4} placeholder="Describe the problem and where it is in your room." className={inputClass} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <div className="sm:col-span-2"><button className={buttonClass}><Send size={16} className="mr-2 inline" aria-hidden="true" />{busy ? 'Sending…' : 'Send request'}</button></div>
      </fieldset></form>
    </SectionCard>}
    <SectionCard title={landlord ? 'Tenant requests' : 'My requests'} description={landlord ? 'Requests from tenants in your boarding house.' : 'Your submitted issues and their latest status.'} action={<label className="text-sm font-medium text-slate-700">Status<select className={inputClass} value={filter} onChange={e => setFilter(e.target.value)}>{statuses.map(status => <option key={status}>{status}</option>)}</select></label>}>
      {loading ? <p role="status" className="text-sm text-slate-500">Loading maintenance requests…</p> : !visible.length ? <EmptySection icon={Wrench} title={requests.length ? 'No matching requests' : 'No requests yet'} description={requests.length ? 'Choose another status to see more requests.' : landlord ? 'Tenant requests will appear here after they are sent.' : 'Your requests will appear here after you send one.'} /> : <div className="grid gap-4 lg:grid-cols-2">{visible.map(request => <article key={request.id} className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-[#f7fbfc] p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="text-xs font-bold uppercase tracking-wide text-brand-700">{request.category} · Room {request.room_number}</p><h3 className="mt-2 break-words text-lg font-bold text-slate-900">{request.title}</h3></div><StatusBadge status={request.status} /></div>
        <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{request.description}</p>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-600"><span>{landlord ? `${request.tenant_name} · ` : ''}Sent {dateLabel(request.created_at)}</span><span className={request.urgency === 'Urgent' ? 'font-bold text-red-700' : 'font-medium text-slate-600'}>{request.urgency} priority</span></div>
        {landlord && <label className="mt-4 block text-sm font-medium text-slate-700">Update status<select aria-label={`Status for ${request.title}`} disabled={busyId !== null} className={inputClass} value={request.status} onChange={e => changeStatus(request.id, e.target.value)}>{statuses.slice(1).map(status => <option key={status}>{status}</option>)}</select></label>}
      </article>)}</div>}
    </SectionCard>
  </div>;
}
