import { useEffect, useRef, useState } from 'react';
import { CircleCheck, Clock3, ClipboardList, DoorOpen, ImageIcon, MessageCircle, Pencil, RefreshCw, Send, ShieldCheck, Wrench, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, PageBanner } from '../components/AppUI';
import { Field, Notice, PhotoInput } from '../components/RecordForm';
import StatusBadge from '../components/StatusBadge';
import { errorMessage } from '../services/records';

const categories = ['Plumbing', 'Electrical', 'Furniture', 'Appliance', 'Other'];
const statuses = ['All', 'Pending', 'In Progress', 'Completed'];
const blankForm = { title: '', category: 'Plumbing', urgency: 'Normal', description: '', issue_photo: null };
const countStyles = [
  { card: 'border-[#172b48] bg-gradient-to-br from-[#111e35] to-[#1b304e] text-white', badge: 'bg-amber-400/15 text-amber-100', icon: 'bg-white/10 text-slate-100' },
  { card: 'border-[#12695f] bg-gradient-to-br from-[#0b7669] to-[#105d5c] text-white', badge: 'bg-white/15 text-white', icon: 'bg-white/10 text-white' },
  { card: 'border-brand-100 bg-gradient-to-br from-[#e9f8f5] to-white text-[#174a50]', badge: 'bg-brand-100 text-brand-800', icon: 'bg-brand-700 text-white' },
];
const formInputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';
const requestBorders = { Pending: 'border-l-amber-400', 'In Progress': 'border-l-sky-500', Completed: 'border-l-brand-600' };
const tenantStatusStyles = {
  Pending: { Icon: Clock3, background: 'bg-amber-50 border-amber-200', icon: 'bg-amber-100 text-amber-800', text: 'text-amber-950', detail: 'Waiting for your landlord to review this request.' },
  'In Progress': { Icon: Wrench, background: 'bg-sky-50 border-sky-200', icon: 'bg-sky-100 text-sky-800', text: 'text-sky-950', detail: 'Your landlord is working on this request.' },
  Completed: { Icon: CircleCheck, background: 'bg-emerald-50 border-emerald-200', icon: 'bg-emerald-100 text-emerald-800', text: 'text-emerald-950', detail: 'This repair has been marked complete.' },
};
const dateLabel = value => new Date(value).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });

export default function MaintenancePage() {
  const { user } = useAuth();
  const landlord = user.role === 'landlord';
  const [requests, setRequests] = useState([]);
  const [assignment, setAssignment] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [formVersion, setFormVersion] = useState(0);
  const [photoDrafts, setPhotoDrafts] = useState({});
  const [editingId, setEditingId] = useState(null);
  const [statusDraft, setStatusDraft] = useState('');
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [viewedPhoto, setViewedPhoto] = useState(null);
  const photoDialogRef = useRef(null);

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
      setForm(blankForm); setFormVersion(value => value + 1); setMessage(data.message);
      setRequests((await api.get('/maintenance')).data.requests);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function changeStatus(id, status) {
    setBusyId(id); setError(''); setMessage('');
    try {
      const { data } = await api.patch(`/maintenance/${id}/status`, { status });
      setRequests((await api.get('/maintenance')).data.requests); setMessage(data.message);
      setEditingId(null);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusyId(null); }
  }

  async function saveCompletionPhoto(id, completionPhoto) {
    setBusyId(id); setError(''); setMessage('');
    try {
      const { data } = await api.patch(`/maintenance/${id}/completion-photo`, { completion_photo: completionPhoto });
      setRequests((await api.get('/maintenance')).data.requests);
      setPhotoDrafts(current => { const next = { ...current }; delete next[id]; return next; });
      setMessage(data.message);
      setEditingId(null);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusyId(null); }
  }

  async function postComment(id, body) {
    setBusyId(id); setError(''); setMessage('');
    try {
      const { data } = await api.post(`/maintenance/${id}/comments`, { body });
      setRequests((await api.get('/maintenance')).data.requests);
      setMessage(data.message);
      return true;
    } catch (e) { setError(errorMessage(e)); return false; }
    finally { setBusyId(null); }
  }

  function closeEdit(id) {
    setEditingId(null);
    setStatusDraft('');
    setPhotoDrafts(current => { const next = { ...current }; delete next[id]; return next; });
  }

  function openPhoto(photo, label) {
    setViewedPhoto({ photo, label });
    photoDialogRef.current?.showModal();
  }

  const visible = requests.filter(request => filter === 'All' || request.status === filter);
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <PageBanner eyebrow="Services" title="Maintenance" description={landlord ? 'Review repair requests from tenants and update their progress.' : 'Report room issues and follow the progress of your requests.'} action={<button type="button" className="bb-refresh-button" disabled={loading || busy || busyId !== null} onClick={() => { setError(''); setLoading(true); setAttempt(n => n + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh</button>} />
    <Notice error={error} message={message} />
    <section aria-label="Maintenance request status" className="grid gap-4 sm:grid-cols-3">{[{ label: 'Pending', icon: ClipboardList, note: 'Waiting for review' }, { label: 'In Progress', icon: Clock3, note: 'Work being handled' }, { label: 'Completed', icon: CircleCheck, note: 'Finished requests' }].map(({ label, icon: Icon, note }, index) => {
      const count = requests.filter(request => request.status === label).length;
      const tone = countStyles[index];
      return <div key={label} className={`relative min-h-40 overflow-hidden rounded-2xl border bg-gradient-to-br p-5 shadow-[0_10px_25px_rgba(15,35,55,0.09)] sm:p-6 ${tone.card}`}>
        <div className="relative flex items-start justify-between gap-3"><span className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold ${tone.badge}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{label}</span><span className={`rounded-xl p-2.5 ${tone.icon}`}><Icon size={20} aria-hidden="true" /></span></div>
        <div className="relative mt-4 flex items-end gap-2"><strong className="text-4xl font-bold leading-none">{loading ? '—' : count}</strong><span className="pb-0.5 text-sm font-medium opacity-85">{label === 'Pending' ? count === 1 ? 'request' : 'requests' : label === 'In Progress' ? 'active' : 'resolved'}</span></div>
        <p className="relative mt-1 text-sm opacity-85">{note}</p>
      </div>;
    })}</section>
    {!landlord && <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.07)]" aria-labelledby="maintenance-form-title">
      <div className="h-1 bg-gradient-to-r from-brand-500 via-brand-700 to-[#0b2545]" />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Wrench size={21} aria-hidden="true" /></span><div><h2 id="maintenance-form-title" className="text-lg font-bold text-slate-900">Send a maintenance request</h2><p className="mt-0.5 text-sm text-slate-600">Tell your landlord what needs fixing in your room.</p></div></div>{assignment && <span className="inline-flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-900"><DoorOpen size={15} aria-hidden="true" />Your request will go to the landlord of Room {assignment.room_number}.</span>}</div>
      <div className="p-5 sm:p-6">{!assignment && <p className="mb-5 rounded-xl bg-sky-50 p-4 text-sm text-sky-900">You need an assigned room before you can send a request. Your earlier requests will still appear below.</p>}
      <form onSubmit={submit}><fieldset disabled={loading || busy || !assignment} className="grid gap-5 sm:grid-cols-2">
        <Field label="Issue title" className={formInputClass} required maxLength={150} placeholder="Example: Leaking faucet" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
        <label className="block text-sm font-medium text-slate-700">Issue type<select className={formInputClass} value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
        <label className="block text-sm font-medium text-slate-700">Urgency<select className={formInputClass} value={form.urgency} onChange={e => setForm({ ...form, urgency: e.target.value })}><option>Normal</option><option>Urgent</option></select></label>
        <label className="block text-sm font-medium text-slate-700 sm:col-span-2">What happened?<span className="float-right text-xs font-normal text-slate-500">Be as specific as possible</span><textarea required maxLength={5000} rows={4} placeholder="Describe the problem and where it is in your room." className={formInputClass} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
        <div className="sm:col-span-2"><PhotoInput key={formVersion} label="Photo of the issue (optional)" hint="JPEG or PNG, up to 2 MB. The photo is sent with your request." value={form.issue_photo} onChange={value => setForm(current => ({ ...current, issue_photo: value }))} onError={setError} disabled={loading || busy || !assignment} primaryButton /></div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5 sm:col-span-2"><button className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50"><Send size={16} aria-hidden="true" />{busy ? 'Sending…' : 'Send request'}</button><span className="inline-flex items-center gap-2 text-xs text-slate-500"><ShieldCheck size={15} className="text-brand-700" aria-hidden="true" />Sent to your property landlord</span></div>
      </fieldset></form></div>
    </section>}
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.07)]" aria-labelledby="maintenance-list-title">
      <div className="h-1 bg-gradient-to-r from-[#0b2545] via-[#0d655e] to-brand-500" />
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><ClipboardList size={21} aria-hidden="true" /></span><div><h2 id="maintenance-list-title" className="text-lg font-bold text-slate-900">{landlord ? 'Tenant requests' : 'My requests'}</h2><p className="mt-0.5 text-sm text-slate-600">{landlord ? 'Requests from tenants in your boarding house.' : 'Your submitted issues and their latest status.'}</p></div></div><label className="text-xs font-bold uppercase tracking-wide text-slate-600">Filter requests<select className={`${formInputClass} min-w-40 bg-white text-sm font-medium normal-case tracking-normal`} value={filter} onChange={e => setFilter(e.target.value)}>{statuses.map(status => <option key={status} value={status}>{status === 'All' ? 'All requests' : status}</option>)}</select></label></div>
      <div className="p-5 sm:p-6">{loading ? <p role="status" className="text-sm text-slate-500">Loading maintenance requests…</p> : !visible.length ? <EmptySection icon={Wrench} title={requests.length ? 'No matching requests' : 'No requests yet'} description={requests.length ? 'Choose another status to see more requests.' : landlord ? 'Tenant requests will appear here after they are sent.' : 'Your requests will appear here after you send one.'} /> : <div className={landlord ? 'space-y-4' : 'grid gap-4 lg:grid-cols-2'}>{visible.map(request => <article key={request.id} className={`overflow-hidden rounded-2xl border border-l-4 border-slate-200 bg-white shadow-[0_8px_22px_rgba(11,37,69,0.07)] transition-shadow hover:shadow-[0_12px_28px_rgba(11,37,69,0.11)] ${requestBorders[request.status] || 'border-l-slate-300'}`}>
          {!landlord && <TenantStatusPanel status={request.status} />}
          <div className="min-w-0 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{landlord && <PersonAvatar name={request.tenant_name} photo={request.tenant_photo} size="large" />}<div className="min-w-0"><p className="text-xs font-bold uppercase tracking-[0.1em] text-brand-700">{request.category} · Room {request.room_number}</p><h3 className="mt-1 break-words text-xl font-bold text-[#0b2545]">{request.title}</h3>{landlord && <p className="mt-1 text-sm font-medium text-slate-600">Posted by {request.tenant_name}</p>}</div></div>{landlord && <StatusBadge status={request.status} size="large" />}</div>
            <p className="mt-4 max-w-3xl whitespace-pre-wrap break-words rounded-xl bg-[#f5faf9] px-4 py-3 text-[15px] leading-6 text-slate-700">{request.description}</p>
            {(request.issue_photo || (request.completion_photo && (!landlord || editingId !== request.id))) && <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {request.issue_photo && <RequestPhoto label="Issue photo" description="Added by the tenant" photo={request.issue_photo} onOpen={() => openPhoto(request.issue_photo, `Issue photo for ${request.title}`)} />}
              {request.completion_photo && (!landlord || editingId !== request.id) && <RequestPhoto label="Repair photo" photo={request.completion_photo} onOpen={() => openPhoto(request.completion_photo, `Repair photo for ${request.title}`)} />}
            </div>}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600"><span>Sent {dateLabel(request.created_at)}</span><div className="flex flex-wrap items-center gap-3"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${request.urgency === 'Urgent' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>{request.urgency} priority</span>{landlord && <button type="button" aria-expanded={editingId === request.id} disabled={busyId !== null} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => { if (editingId === request.id) closeEdit(request.id); else { setEditingId(request.id); setStatusDraft(request.status); setError(''); setMessage(''); } }}><Pencil size={16} aria-hidden="true" />{editingId === request.id ? 'Close edit' : 'Edit request'}</button>}</div></div>
          </div>
          {landlord && editingId === request.id && <div className={`grid gap-5 border-t border-brand-100 bg-[#f2faf8] p-5 sm:p-6 ${request.status === 'Completed' ? 'lg:grid-cols-[minmax(220px,0.7fr)_minmax(0,1fr)]' : ''}`}>
            <div className="max-w-sm"><label className="block text-sm font-semibold text-[#0b2545]">Request status<select aria-label={`Status for ${request.title}`} disabled={busyId !== null} className={`${formInputClass} bg-white`} value={statusDraft} onChange={e => setStatusDraft(e.target.value)}>{statuses.slice(1).map(status => <option key={status}>{status}</option>)}</select></label><button type="button" disabled={busyId !== null || statusDraft === request.status} className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50" onClick={() => changeStatus(request.id, statusDraft)}>{busyId === request.id ? 'Saving…' : 'Save status'}</button></div>
            {request.status === 'Completed' && <div className="border-t border-brand-100 pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0"><PhotoInput label="Repair photo (optional)" hint="JPEG or PNG, up to 2 MB. Tenants can see the saved photo." value={Object.hasOwn(photoDrafts, request.id) ? photoDrafts[request.id] : request.completion_photo} onChange={value => setPhotoDrafts(current => ({ ...current, [request.id]: value }))} onError={setError} disabled={busyId !== null} primaryButton widePreview={Boolean(Object.hasOwn(photoDrafts, request.id) ? photoDrafts[request.id] : request.completion_photo)} /><p className="mt-2 text-xs leading-5 text-slate-600">Choose a photo, then save it separately from the status.</p><button type="button" disabled={busyId !== null || !Object.hasOwn(photoDrafts, request.id)} className="mt-3 inline-flex min-h-11 items-center rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-50" onClick={() => saveCompletionPhoto(request.id, photoDrafts[request.id])}>{busyId === request.id ? 'Saving…' : 'Save repair photo'}</button></div>}
          </div>}
          <MaintenanceComments request={request} landlord={landlord} busy={busyId !== null} onPost={postComment} />
      </article>)}</div>}</div>
    </section>
    <dialog ref={photoDialogRef} aria-label={viewedPhoto?.label || 'Maintenance photo'} onClose={() => setViewedPhoto(null)} className="m-auto w-[min(94vw,1100px)] max-w-none rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl backdrop:bg-[#0b2545]/80 sm:p-4">
      <div className="mb-3 flex items-center justify-between gap-3"><p className="font-bold text-[#0b2545]">{viewedPhoto?.label}</p><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" onClick={() => photoDialogRef.current?.close()}><X size={17} aria-hidden="true" />Close</button></div>
      {viewedPhoto && <img src={viewedPhoto.photo} alt={viewedPhoto.label} className="max-h-[78vh] w-full rounded-xl bg-slate-50 object-contain" />}
    </dialog>
  </div>;
}

function TenantStatusPanel({ status }) {
  const style = tenantStatusStyles[status] || tenantStatusStyles.Pending;
  const { Icon } = style;
  return <div className={`flex items-center gap-3 border-b px-5 py-4 sm:px-6 ${style.background}`}>
    <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${style.icon}`}><Icon size={22} strokeWidth={2.3} aria-hidden="true" /></span>
    <div className="min-w-0"><p className={`text-[11px] font-bold uppercase tracking-[0.12em] ${style.text}`}>Request status</p><p className={`text-lg font-extrabold leading-tight ${style.text}`}>{status}</p><p className={`mt-0.5 text-xs leading-5 ${style.text}`}>{style.detail}</p></div>
  </div>;
}

function RequestPhoto({ label, description, photo, onOpen }) {
  return <figure className="overflow-hidden rounded-2xl border border-brand-100 bg-[#f3faf8] p-3">
    <figcaption className="mb-2 flex items-center justify-between gap-2"><div><p className="text-sm font-bold text-[#0b2545]">{label}</p>{description && <p className="text-xs text-slate-600">{description}</p>}</div><ImageIcon size={19} className="text-brand-700" aria-hidden="true" /></figcaption>
    <button type="button" onClick={onOpen} aria-label={`View full ${label.toLowerCase()}`} className="group block w-full overflow-hidden rounded-xl bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"><img src={photo} alt={label} className="h-48 w-full object-contain transition-transform duration-200 group-hover:scale-[1.02] sm:h-56" /></button>
    <p className="mt-2 text-xs font-medium text-brand-800">Click photo to view larger</p>
  </figure>;
}

function PersonAvatar({ name, photo, size = 'small' }) {
  const dimensions = size === 'large' ? 'h-14 w-14 text-lg' : 'h-9 w-9 text-sm';
  return photo ? <img src={photo} alt={`${name}'s profile`} className={`${dimensions} shrink-0 rounded-full border-2 border-white object-cover shadow-sm`} />
    : <span aria-label={`${name} has no profile photo`} className={`grid ${dimensions} shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-800`}>{name?.trim().charAt(0).toUpperCase() || 'T'}</span>;
}

function MaintenanceComments({ request, landlord, busy, onPost }) {
  const [draft, setDraft] = useState('');
  const comments = request.comments || [];
  if (landlord && !comments.length) return null;
  return <section aria-label={`Comments for ${request.title}`} className="border-t border-brand-100 bg-[#f7fbfa] px-5 py-5 sm:px-6">
    <div className="flex items-center gap-2 text-[#0b2545]"><MessageCircle size={18} className="text-brand-700" aria-hidden="true" /><h4 className="font-bold">Comments</h4><span className="rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-800">{comments.length}</span></div>
    {comments.length ? <ul className="mt-4 space-y-3">{comments.map(comment => <li key={comment.id} className="flex items-start gap-3 rounded-xl bg-white p-3 shadow-sm"><PersonAvatar name={comment.author} photo={comment.photo} /><div className="min-w-0"><div className="flex flex-wrap items-baseline gap-x-2"><p className="font-semibold text-[#0b2545]">{comment.author}</p><time className="text-xs text-slate-500" dateTime={comment.created_at}>{new Date(comment.created_at).toLocaleString('en-PH')}</time></div><p className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-slate-700">{comment.body}</p></div></li>)}</ul> : <p className="mt-3 text-sm text-slate-600">No comments yet.</p>}
    {!landlord && <form className="mt-4 space-y-3" onSubmit={async event => { event.preventDefault(); if (draft.trim() && await onPost(request.id, draft)) setDraft(''); }}><label className="block text-sm font-semibold text-[#0b2545]">Add a comment<textarea required maxLength={1000} rows={3} disabled={busy} className={`${formInputClass} resize-y bg-white`} placeholder="Add an update or question for your landlord…" value={draft} onChange={event => setDraft(event.target.value)} /></label><button type="submit" disabled={busy || !draft.trim()} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50"><Send size={16} aria-hidden="true" />{busy ? 'Posting…' : 'Post comment'}</button></form>}
  </section>;
}
