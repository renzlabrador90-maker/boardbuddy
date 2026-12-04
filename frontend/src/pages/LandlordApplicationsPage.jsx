import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ClipboardList, Search, UserRound } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { EmptySection, PageBanner, SectionCard } from '../components/AppUI';
import { Notice, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

const statuses = ['All', 'Pending', 'Approved', 'Rejected', 'Additional Information Required'];
const dateTime = value => value ? new Date(value).toLocaleString() : '—';
const input = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

export default function LandlordApplicationsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [applications, setApplications] = useState([]);
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('Pending');
  const [query, setQuery] = useState('');
  const [decision, setDecision] = useState('');
  const [messageText, setMessageText] = useState('');
  const [moveIn, setMoveIn] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  async function load() { setApplications((await api.get('/applications/landlord')).data); }
  useEffect(() => {
    let active = true;
    api.get('/applications/landlord').then(({ data }) => { if (active) setApplications(data); })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  const viewId = searchParams.get('view');
  useEffect(() => {
    if (!viewId) return;
    let active = true;
    api.get(`/applications/${viewId}`).then(({ data }) => { if (active) setSelected(data); })
      .catch(e => { if (active) setError(errorMessage(e)); });
    return () => { active = false; };
  }, [viewId]);
  function view(id) { setError(''); setMessage(''); setDecision(''); setMessageText(''); setMoveIn(''); setSearchParams({ view: String(id) }); }
  function close() { setSelected(null); setDecision(''); setSearchParams({}); }
  async function review(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.patch(`/applications/${selected.id}/review`, { status: decision, message: messageText, move_in_date: moveIn });
      setMessage(data.message); await load();
      setSelected((await api.get(`/applications/${selected.id}`)).data);
      setDecision(''); setMessageText(''); setMoveIn('');
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }
  const shown = applications.filter(item => (filter === 'All' || item.status === filter) && `${item.full_name} ${item.room_number} ${item.property_name}`.toLowerCase().includes(query.trim().toLowerCase()));
  const pending = applications.filter(item => item.status === 'Pending').length;
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <PageBanner eyebrow="Property" title="Room applications" description="Review applications from tenants and offer rooms when you approve." />
    <Notice error={error} message={message} />
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-100 bg-brand-50 px-5 py-4"><p className="flex items-center gap-2 text-sm font-bold text-brand-900"><ClipboardList size={18} aria-hidden="true" />{pending} pending {pending === 1 ? 'application' : 'applications'}</p><Link to="/tenants" className={`${secondaryClass} min-h-11`}>Invite a tenant directly</Link></div>
    <section aria-label="Find applications" className="space-y-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-[#f3faf8] p-4 shadow-[0_8px_22px_rgba(11,37,69,0.06)] sm:p-5"><div className="relative max-w-md"><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" /><input type="search" aria-label="Search applications" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search tenant, room, or property" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm outline-none focus:border-brand-700 focus:ring-2 focus:ring-brand-100" /></div><div className="flex flex-wrap gap-2" aria-label="Application status filter">{statuses.map(status => <button key={status} type="button" aria-pressed={filter === status} onClick={() => setFilter(status)} className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${filter === status ? 'bg-brand-700 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:border-brand-200 hover:bg-brand-50'}`}>{status}</button>)}</div></section>
    {loading ? <p role="status" className="text-sm text-slate-600">Loading applications…</p> : !shown.length ? <EmptySection icon={ClipboardList} title={query ? 'No matching applications' : `No ${filter === 'All' ? '' : filter.toLowerCase() + ' '}applications`} description={query ? 'Try another tenant, room, or property name.' : 'Applications will appear here after tenants submit them.'} /> : <div className="grid gap-4 lg:grid-cols-2">{shown.map(application => <article key={application.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(11,37,69,0.07)] transition hover:shadow-md"><div className="h-1 bg-gradient-to-r from-[#0b2545] to-brand-600" /><div className="p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{application.applicant_photo ? <img src={application.applicant_photo} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-50 text-brand-700"><UserRound size={22} aria-hidden="true" /></span>}<div><h2 className="text-lg font-bold text-[#0b2545]">{application.full_name}</h2><p className="mt-0.5 text-sm text-slate-600">Room {application.room_number} · {application.property_name}</p></div></div><StatusBadge status={application.status} /></div><div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4"><p className="text-sm text-slate-600">Applied {dateTime(application.created_at)}</p><button type="button" className={`${buttonClass} min-h-11 px-5`} onClick={() => view(application.id)}>View application</button></div></div></article>)}</div>}
    {selected && <SectionCard title={`Application from ${selected.full_name}`} description={`Room ${selected.room_number} · ${selected.property_name}`} action={<button type="button" className={secondaryClass} onClick={close}>Close</button>}>
      <div className="mb-4 flex flex-wrap items-center gap-3"><StatusBadge status={selected.status} /><span className="text-sm text-slate-500">Sent {dateTime(selected.created_at)}</span></div>
      <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2"><div><dt className="text-slate-500">Contact number</dt><dd className="font-semibold text-slate-900">{selected.contact_number}</dd></div><div><dt className="text-slate-500">Email</dt><dd className="font-semibold text-slate-900">{selected.email || 'Not provided'}</dd></div><div><dt className="text-slate-500">Monthly rent</dt><dd className="font-semibold text-slate-900">{pesos(selected.monthly_rent)}</dd></div><div><dt className="text-slate-500">Notes</dt><dd className="whitespace-pre-wrap font-medium text-slate-900">{selected.notes || 'None'}</dd></div></dl>
      <div className="mt-5"><h3 className="text-sm font-bold text-[#0b2545]">Uploaded valid ID</h3>{selected.valid_id_type?.startsWith('image/') ? <img src={selected.valid_id} alt="Applicant's uploaded ID" className="mt-3 max-h-80 max-w-full rounded-xl border border-slate-200 object-contain" /> : <a href={selected.valid_id} download={`boardbuddy-id-${selected.id}.pdf`} className="mt-3 inline-flex rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-sm font-semibold text-brand-800">Download PDF ID</a>}</div>
      {selected.landlord_message && <p className="mt-5 rounded-xl bg-blue-50 p-4 text-sm text-blue-900">Your message: {selected.landlord_message}</p>}
      {selected.status === 'Pending' && <form onSubmit={review} className="mt-6 space-y-4 border-t border-slate-200 pt-5"><p className="text-sm font-bold text-[#0b2545]">Review application</p><div className="flex flex-wrap gap-2">{['Approved', 'Rejected', 'Additional Information Required'].map(status => <button key={status} type="button" onClick={() => setDecision(status)} className={`min-h-10 rounded-xl px-4 py-2 text-sm font-semibold ${decision === status ? 'bg-brand-700 text-white' : 'border border-brand-200 bg-brand-50 text-brand-800'}`}>{status === 'Approved' ? 'Approve Application' : status === 'Rejected' ? 'Reject Application' : 'Request More Information'}</button>)}</div>{decision === 'Approved' && <label className="block text-sm font-medium text-slate-700">Move-in date<input className={input} type="date" required value={moveIn} onChange={e => setMoveIn(e.target.value)} /><span className="mt-1 block text-xs text-slate-500">Approval creates a room offer. The tenant accepts it on their Profile page.</span></label>}{decision && <label className="block text-sm font-medium text-slate-700">Message to tenant {decision === 'Additional Information Required' ? '' : '(optional)'}<textarea className={`${input} min-h-24`} maxLength={2000} required={decision === 'Additional Information Required'} value={messageText} onChange={e => setMessageText(e.target.value)} /></label>}<button className={`${buttonClass} min-h-11 px-5`} disabled={!decision || busy}>{busy ? 'Saving…' : 'Send decision'}</button></form>}
    </SectionCard>}
  </div>;
}
