import { useEffect, useState } from 'react';
import { Bell, CalendarDays, Megaphone, Pencil, Pin, RefreshCw, Search, Send } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection } from '../components/AppUI';
import AnnouncementComments from '../components/AnnouncementComments';
import { Field, Notice, secondaryClass } from '../components/RecordForm';
import { errorMessage } from '../services/records';

const blankForm = { title: '', body: '', pinned: false };
const dateLabel = value => new Date(value).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
const formInputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

function AnnouncementCard({ item, landlord, busyId, busy, onEdit, onTogglePin, loadedAt }) {
  const isPinned = Boolean(item.pinned);
  const age = loadedAt == null ? null : loadedAt - new Date(item.created_at).getTime();
  const isRecent = !landlord && age != null && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
  const [expanded, setExpanded] = useState(false);
  const longMessage = item.body.length > 320;
  const previewText = item.body.slice(0, 320);
  const preview = longMessage ? previewText.replace(/\s+\S*$/, '').trimEnd() || previewText : item.body;
  const cardStyle = isPinned ? landlord ? 'border-transparent bg-gradient-to-br from-[#f0faf7] to-white shadow-[0_10px_26px_rgba(15,118,110,0.10)]' : 'border-transparent bg-gradient-to-br from-[#e9f8f2] to-white shadow-[0_10px_26px_rgba(15,118,110,0.10)]' : 'border-slate-200 bg-white shadow-sm';
  return <article className={`overflow-hidden rounded-2xl border transition-shadow hover:shadow-md ${cardStyle}`}>
    {isPinned && <div className="h-1 bg-gradient-to-r from-brand-500 to-brand-700" />}
    <div className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`rounded-xl p-2.5 ${isPinned ? 'bg-brand-50 text-brand-700' : 'bg-sky-50 text-[#285d79]'}`}>{isPinned ? <Pin size={19} aria-hidden="true" /> : <Bell size={19} aria-hidden="true" />}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h3 className={`break-words text-base font-bold text-slate-900 ${landlord ? '' : 'sm:text-lg'}`}>{item.title}</h3>{!landlord && isPinned && <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[11px] font-semibold text-brand-800">Pinned</span>}{isRecent && <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">New</span>}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1"><p className="break-words text-xs font-semibold uppercase tracking-wide text-brand-700">{item.property_name || 'Boarding house'}</p>{!landlord && <span className="inline-flex items-center gap-1.5 text-xs text-slate-600"><CalendarDays size={13} aria-hidden="true" />{dateLabel(item.created_at)}</span>}</div>
          </div>
        </div>
        {landlord && <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"><CalendarDays size={13} aria-hidden="true" />{dateLabel(item.created_at)}</span>}
      </div>
      <div className={`mt-4 rounded-xl p-4 ${isPinned ? 'bg-white/80 shadow-sm' : 'bg-slate-50'}`}><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{longMessage && !expanded ? `${preview}…` : item.body}</p>{longMessage && <button type="button" aria-expanded={expanded} className="mt-2 rounded text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" onClick={() => setExpanded(value => !value)}>{expanded ? 'Read less' : 'Read more'}</button>}</div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5"><Pin size={13} className={isPinned ? 'text-brand-700' : 'text-slate-400'} aria-hidden="true" />Posted by {item.author}</span>
        {landlord && <div className="flex flex-wrap items-center gap-2">
          <button type="button" disabled={busy || busyId !== null} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => onEdit(item)}><Pencil size={16} aria-hidden="true" />Edit</button>
          <button type="button" disabled={busy || busyId !== null} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-semibold text-brand-800 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => onTogglePin(item)}><Pin size={16} aria-hidden="true" />{isPinned ? 'Unpin notice' : 'Pin notice'}</button>
        </div>}
      </div>
      {landlord && <AnnouncementComments announcementId={item.id} canComment={false} />}
    </div>
  </article>;
}

function TenantNoticeCard({ item, loadedAt }) {
  const pinned = Boolean(item.pinned);
  const age = loadedAt == null ? null : loadedAt - new Date(item.created_at).getTime();
  const recent = age != null && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
  const [expanded, setExpanded] = useState(false);
  const longMessage = item.body.length > 320;
  const previewText = item.body.slice(0, 320);
  const preview = longMessage ? previewText.replace(/\s+\S*$/, '').trimEnd() || previewText : item.body;
  return <article className={`relative overflow-hidden rounded-[22px] border shadow-[0_10px_28px_rgba(16,55,68,0.08)] transition-shadow hover:shadow-[0_14px_32px_rgba(16,55,68,0.13)] ${pinned ? 'border-[#bce5d9] bg-gradient-to-br from-[#dcf4eb] via-[#f0faf6] to-white' : 'border-[#cadfe9] bg-gradient-to-br from-[#eaf5fb] to-white'}`}>
    <div aria-hidden="true" className={`absolute inset-y-0 left-0 w-1.5 ${pinned ? 'bg-brand-600' : 'bg-[#70a9c3]'}`} />
    <div className="p-5 pl-6 sm:p-6 sm:pl-7">
      <div className="flex items-start gap-4"><span className={`shrink-0 rounded-xl p-3 ${pinned ? 'bg-brand-700 text-white' : 'bg-[#e4f1f8] text-[#255b76]'}`}>{pinned ? <Pin size={21} aria-hidden="true" /> : <Bell size={21} aria-hidden="true" />}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="break-words text-xs font-bold uppercase tracking-[0.1em] text-brand-800">{item.property_name || 'Boarding house'}</p>{pinned && <span className="rounded-full bg-brand-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">Pinned</span>}{recent && <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">New</span>}</div><h3 className="mt-2 break-words text-lg font-bold leading-snug text-[#0b2545] sm:text-xl">{item.title}</h3><p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600"><CalendarDays size={14} aria-hidden="true" />{dateLabel(item.created_at)}</p></div></div>
      <div className="mt-5 border-t border-slate-200/80 pt-4"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{longMessage && !expanded ? `${preview}…` : item.body}</p>{longMessage && <button type="button" aria-expanded={expanded} className="mt-3 rounded text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" onClick={() => setExpanded(value => !value)}>{expanded ? 'Read less' : 'Read more'}</button>}</div>
      <p className="mt-5 border-t border-slate-200/80 pt-4 text-xs text-slate-600">Posted by <span className="font-semibold text-slate-800">{item.author}</span></p>
      <AnnouncementComments announcementId={item.id} canComment />
    </div>
  </article>;
}

function TenantAnnouncements({ announcements, pinned, regular, visible, query, search, onSearch, loading, error, onRefresh, loadedAt }) {
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <header className="relative overflow-hidden rounded-[24px] bg-gradient-to-r from-[#0b2545] via-[#0c4852] to-[#0e766e] p-6 text-white shadow-[0_14px_30px_rgba(11,37,69,0.16)] sm:p-8"><div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/15 bg-white/5" /><div className="relative flex flex-wrap items-start justify-between gap-5"><div className="flex items-start gap-4"><span className="rounded-2xl bg-white/15 p-3"><Megaphone size={26} aria-hidden="true" /></span><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-100">Community updates</p><h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">Announcements</h1><p className="mt-2 max-w-xl text-sm leading-6 text-white/85">Updates and reminders from your boarding house.</p>{!loading && <span className="mt-4 inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold">{announcements.length} {announcements.length === 1 ? 'notice' : 'notices'}</span>}</div></div><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50" disabled={loading} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true" />Refresh</button></div></header>
    <Notice error={error} />
    {announcements.length >= 6 && <label className="relative block max-w-md text-sm font-medium text-slate-700"><span className="sr-only">Search announcements</span><Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" value={search} onChange={event => onSearch(event.target.value)} placeholder="Search announcements" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></label>}
    {loading ? <p role="status" className="text-sm text-slate-600">Loading announcements…</p> : !announcements.length ? <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><EmptySection icon={Bell} title="No announcements yet" description="Updates from your landlord will appear here." /></div> : query && !visible.length ? <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No announcements match your search.</p> : <div className="space-y-8">
      {pinned.length > 0 && <section aria-labelledby="tenant-pinned-heading"><div className="mb-4 flex items-center gap-2"><Pin size={18} className="text-brand-700" aria-hidden="true" /><h2 id="tenant-pinned-heading" className="text-lg font-bold text-[#0b2545]">Important notices</h2></div><div className={`grid gap-4 ${pinned.length > 1 ? 'lg:grid-cols-2' : ''}`}>{pinned.map(item => <TenantNoticeCard key={item.id} item={item} loadedAt={loadedAt} />)}</div></section>}
      {regular.length > 0 && <section aria-labelledby="tenant-regular-heading"><div className="mb-4 flex items-center gap-2"><Bell size={18} className="text-brand-700" aria-hidden="true" /><h2 id="tenant-regular-heading" className="text-lg font-bold text-[#0b2545]">Latest announcements</h2></div><div className={`grid gap-4 ${regular.length > 1 ? 'lg:grid-cols-2' : ''}`}>{regular.map(item => <TenantNoticeCard key={item.id} item={item} loadedAt={loadedAt} />)}</div></section>}
    </div>}
  </div>;
}

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const landlord = user.role === 'landlord';
  const [announcements, setAnnouncements] = useState([]);
  const [loadedAt, setLoadedAt] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/announcements').then(({ data }) => { if (active) { setAnnouncements(data.announcements); setLoadedAt(Date.now()); } })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  function closeForm() {
    setFormOpen(false);
    setEditingId(null);
    setForm(blankForm);
  }

  function openNewForm() {
    setForm(blankForm);
    setEditingId(null);
    setFormOpen(true);
    setError('');
    setMessage('');
  }

  function editAnnouncement(item) {
    setForm({ title: item.title, body: item.body, pinned: Boolean(item.pinned) });
    setEditingId(item.id);
    setFormOpen(true);
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function submitAnnouncement(event) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const { data } = editingId
        ? await api.put(`/announcements/${editingId}`, form)
        : await api.post('/announcements', form);
      const refreshed = await api.get('/announcements');
      setAnnouncements(refreshed.data.announcements);
      setLoadedAt(Date.now());
      setSearch('');
      closeForm();
      setMessage(data.message);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  async function togglePin(item) {
    setBusyId(item.id); setError(''); setMessage('');
    try {
      const { data } = await api.patch(`/announcements/${item.id}/pin`, { pinned: !item.pinned });
      setAnnouncements((await api.get('/announcements')).data.announcements); setMessage(data.message);
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusyId(null); }
  }

  const query = search.trim().toLocaleLowerCase();
  const visible = query ? announcements.filter(item => [item.title, item.body, item.property_name, item.author].some(value => String(value || '').toLocaleLowerCase().includes(query))) : announcements;
  const pinned = visible.filter(item => item.pinned);
  const regular = visible.filter(item => !item.pinned);
  if (!landlord) return <TenantAnnouncements announcements={announcements} pinned={pinned} regular={regular} visible={visible} query={query} search={search} onSearch={setSearch} loading={loading} error={error} loadedAt={loadedAt} onRefresh={() => { setError(''); setLoading(true); setAttempt(n => n + 1); }} />;
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><span className="inline-flex rounded-full bg-brand-100 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-800">Community</span><h1 className="mt-3 text-2xl font-bold tracking-tight text-[#0b2545] sm:text-3xl">Announcements</h1><p className="mt-1 text-sm leading-6 text-slate-600">{landlord ? 'Share updates and reminders with tenants in your boarding house.' : 'Read updates and reminders from your boarding house.'}</p></div><div className="flex flex-wrap gap-2">{landlord && <button type="button" aria-expanded={formOpen} aria-controls="announcement-form" disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={formOpen ? closeForm : openNewForm}><Megaphone size={16} aria-hidden="true" />{formOpen ? 'Close form' : 'Post announcement'}</button>}<button type="button" className={`${secondaryClass} inline-flex items-center gap-2 bg-white`} disabled={loading || busy || busyId !== null} onClick={() => { setError(''); setLoading(true); setAttempt(n => n + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh</button></div></header>
    <Notice error={error} message={message} />
    {landlord && formOpen && <section id="announcement-form" className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.07)]" aria-labelledby="announcement-form-title"><div className="h-1 bg-gradient-to-r from-brand-500 to-[#0b2545]" /><div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6"><span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Megaphone size={21} aria-hidden="true" /></span><div><h2 id="announcement-form-title" className="text-lg font-bold text-slate-900">{editingId ? 'Edit announcement' : 'Post an announcement'}</h2><p className="mt-0.5 text-sm text-slate-600">{editingId ? 'Update this notice for your tenants.' : 'Your current tenants will see it on this page.'}</p></div></div><form onSubmit={submitAnnouncement} className="p-5 sm:p-6"><fieldset disabled={loading || busy} className="space-y-4">
      <Field label="Title" className={formInputClass} required maxLength={150} placeholder="Example: Water service update" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
      <label className="block text-sm font-medium text-slate-700">Message<textarea required rows={5} maxLength={10000} placeholder="Write the details tenants need to know." className={formInputClass} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} /></label>
      <label className="flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm font-medium text-brand-900"><input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} className="h-4 w-4 accent-brand-700" />Pin this notice so it stays at the top</label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50">{editingId ? <Pencil size={16} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}{busy ? (editingId ? 'Saving…' : 'Posting…') : (editingId ? 'Save changes' : 'Post announcement')}</button>
        <button type="button" className={secondaryClass} onClick={closeForm}>Cancel</button>
      </div>
    </fieldset></form></section>}
    {announcements.length >= 6 && <label className="relative block max-w-md text-sm font-medium text-slate-700"><span className="sr-only">Search announcements</span><Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search announcements" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></label>}
    {query && !visible.length && <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No announcements match your search.</p>}
    {(!query || visible.length > 0) &&
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <section className="min-h-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.06)]" aria-labelledby="pinned-heading"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 id="pinned-heading" className="text-lg font-bold text-slate-900">Pinned notices</h2><p className="mt-1 text-sm text-slate-600">Important updates stay easy to find.</p></div><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">{pinned.length} pinned</span></div><div className="p-5 sm:p-6">
        {loading ? <p role="status" className="text-sm text-slate-500">Loading notices…</p> : !pinned.length ? <EmptySection icon={Pin} title={query ? 'No matching pinned notices' : 'No pinned notices'} description={query ? 'Try another search.' : 'Pinned announcements will appear here.'} /> : <div className="space-y-4">{pinned.map(item => <AnnouncementCard key={item.id} item={item} landlord={landlord} busyId={busyId} busy={busy} onEdit={editAnnouncement} onTogglePin={togglePin} />)}</div>}
      </div></section>
      <section className="min-h-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.06)]" aria-labelledby="more-heading"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 id="more-heading" className="text-lg font-bold text-slate-900">More announcements</h2><p className="mt-1 text-sm text-slate-600">Other posts from your boarding house.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{regular.length} posts</span></div><div className="p-5 sm:p-6">
        {loading ? <p role="status" className="text-sm text-slate-500">Loading announcements…</p> : !regular.length ? <EmptySection icon={Bell} title={query ? 'No matching announcements' : announcements.length ? 'No other announcements' : 'No announcements yet'} description={query ? 'Try another search.' : announcements.length ? 'All current notices are pinned.' : landlord ? 'Use Post announcement above to share an update.' : 'Your landlord has not posted any announcements yet.'} /> : <div className="space-y-4">{regular.map(item => <AnnouncementCard key={item.id} item={item} landlord={landlord} busyId={busyId} busy={busy} onEdit={editAnnouncement} onTogglePin={togglePin} />)}</div>}
      </div></section>
    </div>}
  </div>;
}
