import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ClipboardList, DoorOpen } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { EmptySection, SectionCard } from '../components/AppUI';
import { Notice, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import ApplicationIdPreview from '../components/ApplicationIdPreview';

const input = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100';
const dateTime = value => value ? new Date(value).toLocaleString() : '—';

export default function MyApplicationsSection({ onBrowse }) {
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function load() { setApplications((await api.get('/applications/mine')).data); }
  useEffect(() => {
    let active = true;
    api.get('/applications/mine').then(({ data }) => { if (active) setApplications(data); })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  async function view(application) {
    setError(''); setMessage('');
    try {
      const { data } = await api.get(`/applications/${application.id}`);
      setSelected(data);
      setForm({ full_name: data.full_name, contact_number: data.contact_number, email: data.email || '', notes: data.notes || '', valid_id: null });
      setFileName('');
    } catch (e) { setError(errorMessage(e)); }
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
  async function resubmit(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.put(`/applications/${selected.id}/resubmit`, form);
      setMessage(data.message); setSelected(null); setForm(null); await load();
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  return <div className="space-y-6">
    <Notice error={error} message={message} />
    <p className="text-sm text-slate-600">Track your requests and respond when a landlord asks for more information.</p>
    <button type="button" onClick={onBrowse} className={`${buttonClass} inline-flex min-h-11 items-center px-5`}>Browse available rooms</button>
    {loading ? <p role="status" className="text-sm text-slate-600">Loading applications…</p> : !applications.length ? <EmptySection icon={ClipboardList} title="No applications yet" description="Browse available rooms and apply for one you like." /> : <div className="grid gap-4 lg:grid-cols-2">{applications.map(application => <article key={application.id} className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5 shadow-sm"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{application.photo ? <img src={application.photo} alt="" className="h-14 w-14 rounded-xl object-cover" /> : <span className="grid h-14 w-14 place-items-center rounded-xl bg-white text-brand-700"><DoorOpen size={24} aria-hidden="true" /></span>}<div><h2 className="font-bold text-[#0b2545]">Room {application.room_number}</h2><p className="text-sm text-slate-600">{application.property_name}</p></div></div><StatusBadge status={application.status} /></div><p className="mt-4 text-sm text-slate-600">Applied {dateTime(application.created_at)} · {pesos(application.monthly_rent)} / month</p>{application.landlord_message && <p className="mt-3 rounded-xl bg-white p-3 text-sm text-slate-700">Landlord: {application.landlord_message}</p>}{application.status === 'Approved' && <p className="mt-3 text-sm text-brand-800">{application.invitation_status === 'pending' ? 'Your room offer is ready on your Profile page.' : application.invitation_status === 'accepted' ? 'You accepted the room offer.' : 'The room offer is no longer pending.'}</p>}<button type="button" className={`${secondaryClass} mt-4 min-h-11 bg-white`} onClick={() => view(application)}>View application</button></article>)}</div>}
    {selected && <SectionCard title={`Room ${selected.room_number} application`} description={`${selected.property_name} · Submitted ${dateTime(selected.created_at)}`} action={<button type="button" className={secondaryClass} onClick={() => setSelected(null)}>Close</button>}>
      <div className="mb-4 flex flex-wrap items-center gap-3"><StatusBadge status={selected.status} />{selected.status === 'Approved' && <Link to="/profile" className="text-sm font-semibold text-brand-700 underline">Review room offer</Link>}</div>
      {selected.landlord_message && <p className="mb-4 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">{selected.landlord_message}</p>}
      {selected.status === 'Additional Information Required' && form ? <form onSubmit={resubmit}><fieldset disabled={busy} className="space-y-4"><div className="grid gap-4 sm:grid-cols-2"><label className="text-sm font-medium">Full name<input className={input} required maxLength={150} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></label><label className="text-sm font-medium">Contact number<input className={input} type="tel" required maxLength={30} value={form.contact_number} onChange={e => setForm({ ...form, contact_number: e.target.value })} /></label></div><label className="block text-sm font-medium">Email address (optional)<input className={input} type="email" maxLength={255} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label><label className="block text-sm font-medium">Additional notes<textarea className={`${input} min-h-28`} maxLength={2000} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></label><div><p className="text-sm font-medium">Replace valid ID (optional)</p><label className={`${buttonClass} mt-2 inline-flex min-h-11 cursor-pointer items-center px-5`}>Choose ID<input className="sr-only" type="file" accept="image/jpeg,image/png,application/pdf" onChange={chooseId} /></label><span className="ml-3 text-sm text-slate-600">{fileName || 'Current ID kept'}</span><ApplicationIdPreview value={form.valid_id} currentValue={selected.valid_id} fileName={fileName} disabled={busy} onRemove={() => { setForm(current => ({ ...current, valid_id: null })); setFileName(''); setError(''); }} /></div><button className={`${buttonClass} min-h-11 px-5`}>{busy ? 'Sending…' : 'Send updated information'}</button></fieldset></form> : <div className="space-y-2 text-sm text-slate-700"><p><strong>Applicant:</strong> {selected.full_name}</p><p><strong>Contact:</strong> {selected.contact_number}</p><p><strong>Email:</strong> {selected.email || 'Not provided'}</p><p><strong>Notes:</strong> {selected.notes || 'None'}</p></div>}
    </SectionCard>}
  </div>;
}
