import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, DoorOpen, Pencil, Trash2, X } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { EmptySection, SectionCard } from '../components/AppUI';
import { Notice, buttonClass, inputClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import ApplicationIdPreview from '../components/ApplicationIdPreview';

const dateTime = value => value ? new Date(value).toLocaleString() : '—';
const labelClass = 'block text-sm font-semibold text-[#0b2545]';
const dangerClass = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50';

export default function MyApplicationsSection({ onBrowse }) {
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [form, setForm] = useState(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [openingId, setOpeningId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const cancelDeleteRef = useRef(null);
  const detailsRef = useRef(null);
  async function load() { setApplications((await api.get('/applications/mine')).data); }
  useEffect(() => {
    let active = true;
    api.get('/applications/mine').then(({ data }) => { if (active) setApplications(data); })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!deleting) return;
    cancelDeleteRef.current?.focus();
    const onEscape = event => { if (event.key === 'Escape' && !busy) setDeleting(null); };
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [deleting, busy]);
  useEffect(() => {
    if (selected) detailsRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }, [selected]);
  async function view(application, edit = false) {
    setError(''); setMessage(''); setOpeningId(application.id);
    try {
      const { data } = await api.get(`/applications/${application.id}`);
      setSelected(data);
      setEditing(edit && ['Pending', 'Additional Information Required'].includes(data.status));
      setForm({ full_name: data.full_name, contact_number: data.contact_number, email: data.email || '', notes: data.notes || '', valid_id: null });
      setFileName('');
    } catch (e) { setError(errorMessage(e)); }
    finally { setOpeningId(null); }
  }
  async function chooseId(event) {
    const file = event.target.files?.[0]; event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type) || file.size > 2 * 1024 * 1024) { setError('Choose a JPEG, PNG, or PDF ID under 2 MB.'); return; }
    try {
      const value = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      setForm(current => ({ ...current, valid_id: value })); setFileName(file.name); setError('');
    } catch { setError('This ID file could not be opened.'); }
  }
  async function save(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const path = selected.status === 'Additional Information Required' ? '/resubmit' : '';
      const { data } = await api.put(`/applications/${selected.id}${path}`, form);
      setApplications(current => current.map(application => application.id === selected.id ? {
        ...application, full_name: form.full_name, contact_number: form.contact_number,
        email: form.email, notes: form.notes,
        status: path ? 'Pending' : application.status,
        landlord_message: path ? null : application.landlord_message,
      } : application));
      setMessage(data.message); setSelected(null); setEditing(false);
      try { await load(); } catch { setMessage(`${data.message} Refresh the page to see the latest details.`); }
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  async function remove() {
    setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.delete(`/applications/${deleting.id}`);
      setApplications(current => current.filter(application => application.id !== deleting.id));
      setMessage(data.message);
      if (selected?.id === deleting.id) setSelected(null);
      setDeleting(null);
      try { await load(); } catch { /* The deleted card is already removed from this view. */ }
    } catch (e) { setDeleting(null); setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <Notice error={error} message={message} />
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-gradient-to-r from-brand-50 to-white px-5 py-4 shadow-sm"><div><h2 className="font-bold text-[#0b2545]">Your applications</h2><p className="mt-1 text-sm text-slate-600">Check each room request and update pending details.</p></div><button type="button" onClick={onBrowse} className={`${buttonClass} min-h-11`}>Browse rooms</button></div>
    {loading ? <p role="status" className="rounded-2xl bg-white p-6 text-sm text-slate-600">Loading applications…</p>
      : !applications.length ? <EmptySection icon={ClipboardList} title="No applications yet" description="Browse available rooms and apply for one you like." />
        : <div className="grid gap-4 lg:grid-cols-2">{applications.map(application => <article key={application.id} className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-[0_10px_28px_rgba(11,37,69,0.08)] transition-shadow hover:shadow-[0_14px_32px_rgba(11,37,69,0.12)]"><div className="h-1 bg-gradient-to-r from-[#0b2545] to-brand-600" /><div className="space-y-4 p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{application.photo ? <img src={application.photo} alt="" className="h-16 w-16 rounded-xl object-cover" /> : <span className="grid h-16 w-16 place-items-center rounded-xl bg-brand-50 text-brand-700"><DoorOpen size={26} aria-hidden="true" /></span>}<div><h3 className="text-lg font-bold text-[#0b2545]">Room {application.room_number}</h3><p className="text-sm text-slate-600">{application.property_name}</p></div></div><StatusBadge status={application.status} /></div><div className="rounded-xl bg-[#f2f8f7] px-4 py-3 text-sm text-slate-700"><p>Applied {dateTime(application.created_at)}</p><p className="mt-1 font-bold text-brand-800">{pesos(application.monthly_rent)} / month</p></div>{application.landlord_message && <p className="rounded-xl border border-brand-100 bg-brand-50 p-3 text-sm text-slate-700">Landlord: {application.landlord_message}</p>}{application.status === 'Approved' && <p className="text-sm font-medium text-brand-800">{application.invitation_status === 'pending' ? 'Your room offer is ready on your Profile page.' : application.invitation_status === 'accepted' ? 'You accepted the room offer.' : 'The room offer is no longer pending.'}</p>}<div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4"><button type="button" className={`${secondaryClass} min-h-11`} disabled={openingId !== null} onClick={() => view(application)}>{openingId === application.id ? "Loading…" : "View details"}</button>{['Pending', 'Additional Information Required'].includes(application.status) && <button type="button" className={`${buttonClass} min-h-11 gap-2`} disabled={openingId !== null} onClick={() => view(application, true)}><Pencil size={16} aria-hidden="true" />{application.status === 'Pending' ? 'Edit' : 'Add information'}</button>}{application.status === 'Pending' && <button type="button" className={dangerClass} onClick={() => setDeleting(application)}><Trash2 size={16} aria-hidden="true" />Delete</button>}</div></div></article>)}</div>}
    {selected && <div ref={detailsRef}><SectionCard title={`Room ${selected.room_number} application`} description={`${selected.property_name} · Submitted ${dateTime(selected.created_at)}`} action={<button type="button" className={secondaryClass} onClick={() => { setSelected(null); setEditing(false); }}>Close</button>}><div className="mb-5 flex flex-wrap items-center gap-3"><StatusBadge status={selected.status} />{selected.status === 'Approved' && <Link to="/profile" className="text-sm font-semibold text-brand-700 underline">Review room offer</Link>}</div>{selected.landlord_message && <p className="mb-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">{selected.landlord_message}</p>}{editing && form ? <form onSubmit={save} className="rounded-2xl border border-brand-100 bg-[#f7fbfa] p-4 sm:p-6"><fieldset disabled={busy} className="space-y-5"><div className="grid gap-4 sm:grid-cols-2"><label className={labelClass}>Full name<input className={inputClass} required maxLength={150} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></label><label className={labelClass}>Contact number<input className={inputClass} type="tel" required maxLength={30} value={form.contact_number} onChange={e => setForm({ ...form, contact_number: e.target.value })} /></label></div><label className={labelClass}>Email address <span className="font-normal text-slate-500">(optional)</span><input className={inputClass} type="email" maxLength={255} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label className={labelClass}>Additional notes <span className="font-normal text-slate-500">(optional)</span><textarea className={`${inputClass} min-h-28`} maxLength={2000} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label><div><p className={labelClass}>Replace valid ID <span className="font-normal text-slate-500">(optional)</span></p><label className={`${buttonClass} mt-2 inline-flex min-h-11 cursor-pointer items-center focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-700`}>Choose ID<input className="sr-only" type="file" accept="image/jpeg,image/png,application/pdf" onChange={chooseId} /></label><span className="ml-3 text-sm text-slate-600">{fileName || 'Current ID kept'}</span><ApplicationIdPreview value={form.valid_id} currentValue={selected.valid_id} fileName={fileName} disabled={busy} onRemove={() => { setForm(current => ({ ...current, valid_id: null })); setFileName(''); setError(''); }} /></div><div className="flex flex-wrap gap-3"><button className={`${buttonClass} min-h-11`}>{busy ? 'Saving…' : selected.status === 'Pending' ? 'Save changes' : 'Send updated information'}</button><button type="button" className={secondaryClass} onClick={() => setEditing(false)}>Cancel</button></div></fieldset></form> : <div className="grid gap-3 rounded-2xl bg-[#f7fbfa] p-5 text-sm text-slate-700 sm:grid-cols-2"><p><strong>Applicant:</strong> {selected.full_name}</p><p><strong>Contact:</strong> {selected.contact_number}</p><p><strong>Email:</strong> {selected.email || 'Not provided'}</p><p><strong>Notes:</strong> {selected.notes || 'None'}</p></div>}</SectionCard></div>}
    {deleting && <div className="fixed inset-0 z-50 grid place-items-center bg-[#0b2545]/65 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !busy) setDeleting(null); }}><div role="alertdialog" aria-modal="true" aria-labelledby="delete-application-title" aria-describedby="delete-application-description" className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"><div className="flex items-start justify-between gap-3"><span className="grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-red-700"><Trash2 size={22} aria-hidden="true" /></span><button type="button" aria-label="Close" disabled={busy} onClick={() => setDeleting(null)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X size={20} /></button></div><h2 id="delete-application-title" className="mt-4 text-xl font-bold text-[#0b2545]">Delete pending application?</h2><p id="delete-application-description" className="mt-2 text-sm text-slate-600">Your application for Room {deleting.room_number} will be removed. You can apply again while the room is available.</p><div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" ref={cancelDeleteRef} disabled={busy} className={secondaryClass} onClick={() => setDeleting(null)}>Keep application</button><button type="button" disabled={busy} className={dangerClass} onClick={remove}><Trash2 size={16} aria-hidden="true" />{busy ? 'Deleting…' : 'Delete application'}</button></div></div></div>}
  </div>;
}
