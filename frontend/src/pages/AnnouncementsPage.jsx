import { useEffect, useState } from 'react';
import { Bell, CalendarDays, Megaphone, Pencil, Pin, RefreshCw, Search, Send } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, PageBanner } from '../components/AppUI';
import AnnouncementComments from '../components/AnnouncementComments';
import { Field, Notice, secondaryClass } from '../components/RecordForm';
import { errorMessage } from '../services/records';

const blankForm = { title: '', body: '', pinned: false };
const dateLabel = value => new Date(value).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' });
const formInputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';
const roleLabel = role => role === 'landlord' ? 'Landlord' : 'Tenant';

function AuthorLabel({ item }) {
  return <div className="flex min-w-0 items-center gap-2.5">{item.author_photo ? <img src={item.author_photo} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm" /> : <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-700 to-[#0b2545] text-sm font-bold text-white">{item.author?.trim()?.[0]?.toUpperCase() || '?'}</span>}<div className="min-w-0"><p className="text-[11px] font-medium text-slate-500">Posted by</p><p className="truncate text-sm font-bold text-[#0b2545]">{item.author}</p><span className="text-[11px] font-bold uppercase tracking-wide text-brand-700">{roleLabel(item.author_role)}</span></div></div>;
}

function AnnouncementForm({ form, setForm, editingId, busy, loading, landlord, onSubmit, onClose }) {
  return <section id="announcement-form" className="overflow-hidden rounded-2xl border border-brand-100 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.09)]" aria-labelledby="announcement-form-title"><div className="h-1 bg-gradient-to-r from-brand-500 to-[#0b2545]" /><div className="flex items-center gap-3 border-b border-slate-100 px-5 py-5 sm:px-6"><span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Megaphone size={21} aria-hidden="true" /></span><div><h2 id="announcement-form-title" className="text-lg font-bold text-slate-900">{editingId ? 'Edit announcement' : 'Post an announcement'}</h2><p className="mt-0.5 text-sm text-slate-600">People in your boarding house will see this notice.</p></div></div><form onSubmit={onSubmit} className="p-5 sm:p-6"><fieldset disabled={loading || busy} className="space-y-4">
    <Field label="Title" className={formInputClass} required maxLength={150} placeholder="Example: Water service update" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
    <label className="block text-sm font-medium text-slate-700">Message<textarea required rows={5} maxLength={10000} placeholder="Share an update with your boarding house." className={formInputClass} value={form.body} onChange={e => setForm({ ...form, body: e.target.value })} /></label>
    {landlord && <label className="flex items-center gap-3 rounded-xl border border-brand-100 bg-brand-50 p-4 text-sm font-medium text-brand-900"><input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} className="h-4 w-4 accent-brand-700" />Pin this notice so it stays at the top</label>}
    <div className="flex flex-wrap gap-3"><button type="submit" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-50">{editingId ? <Pencil size={16} aria-hidden="true" /> : <Send size={16} aria-hidden="true" />}{busy ? 'Saving…' : editingId ? 'Save changes' : 'Post announcement'}</button><button type="button" className={secondaryClass} onClick={onClose}>Cancel</button></div>
  </fieldset></form></section>;
}

function AnnouncementCard({ item, landlord, currentUserId, busyId, busy, onEdit, onTogglePin, loadedAt }) {
  const isPinned = Boolean(item.pinned);
  const age = loadedAt == null ? null : loadedAt - new Date(item.created_at).getTime();
  const isRecent = !landlord && age != null && age >= 0 && age <= 7 * 24 * 60 * 60 * 1000;
  const [expanded, setExpanded] = useState(false);
  const longMessage = item.body.length > 320;
  const previewText = item.body.slice(0, 320);
  const preview = longMessage ? previewText.replace(/\s+\S*$/, '').trimEnd() || previewText : item.body;
  const cardStyle = isPinned ? 'border-transparent bg-gradient-to-br from-[#def5eb] via-[#edf9f4] to-white shadow-[0_12px_28px_rgba(15,118,110,0.13)]' : 'border-slate-200 bg-white shadow-sm';
  return <article className={`overflow-hidden rounded-2xl border transition-shadow hover:shadow-md ${cardStyle}`}>
    {isPinned && <div className="h-1.5 bg-gradient-to-r from-brand-500 to-brand-700" />}
    <div className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className={`rounded-xl p-2.5 shadow-sm ${isPinned ? 'bg-brand-700 text-white' : 'bg-sky-50 text-[#285d79]'}`}>{isPinned ? <Pin size={19} fill="currentColor" aria-hidden="true" /> : <Bell size={19} aria-hidden="true" />}</span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h3 className={`break-words text-base font-bold text-slate-900 ${landlord ? '' : 'sm:text-lg'}`}>{item.title}</h3>{isPinned && <span className="inline-flex items-center gap-1 rounded-full bg-brand-700 px-2.5 py-0.5 text-[11px] font-semibold text-white"><Pin size={11} fill="currentColor" aria-hidden="true" />Pinned</span>}{isRecent && <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">New</span>}</div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1"><p className="break-words text-xs font-semibold uppercase tracking-wide text-brand-700">{item.property_name || 'Boarding house'}</p>{!landlord && <span className="inline-flex items-center gap-1.5 text-xs text-slate-600"><CalendarDays size={13} aria-hidden="true" />{dateLabel(item.created_at)}</span>}</div>
            <div className="mt-4"><AuthorLabel item={item} /></div>
          </div>
        </div>
        {landlord && <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600"><CalendarDays size={13} aria-hidden="true" />{dateLabel(item.created_at)}</span>}
      </div>
      <div className={`mt-4 rounded-xl p-4 ${isPinned ? 'bg-white/80 shadow-sm' : 'bg-slate-50'}`}><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{longMessage && !expanded ? `${preview}…` : item.body}</p>{longMessage && <button type="button" aria-expanded={expanded} className="mt-2 rounded text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" onClick={() => setExpanded(value => !value)}>{expanded ? 'Read less' : 'Read more'}</button>}</div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-xs text-slate-500">
        {landlord && <div className="flex flex-wrap items-center gap-2">
          {Number(item.author_id) === Number(currentUserId) && <button type="button" disabled={busy || busyId !== null} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => onEdit(item)}><Pencil size={16} aria-hidden="true" />Edit</button>}
          <button type="button" disabled={busy || busyId !== null} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-brand-100 bg-white px-4 py-2 text-sm font-semibold text-brand-800 transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-50" onClick={() => onTogglePin(item)}><Pin size={16} fill={isPinned ? 'currentColor' : 'none'} aria-hidden="true" />{isPinned ? 'Unpin notice' : 'Pin notice'}</button>
        </div>}
      </div>
      {landlord && <AnnouncementComments announcementId={item.id} canComment={false} canDelete />}
    </div>
  </article>;
}

function TenantNoticeCard({ item, loadedAt, currentUserId, onEdit }) {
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
      <div className="flex items-start gap-4"><span className={`shrink-0 rounded-xl p-3 ${pinned ? 'bg-brand-700 text-white' : 'bg-[#e4f1f8] text-[#255b76]'}`}>{pinned ? <Pin size={21} aria-hidden="true" /> : <Bell size={21} aria-hidden="true" />}</span><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><p className="break-words text-xs font-bold uppercase tracking-[0.1em] text-brand-800">{item.property_name || 'Boarding house'}</p>{pinned && <span className="rounded-full bg-brand-700 px-2.5 py-0.5 text-[11px] font-semibold text-white">Pinned</span>}{recent && <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[11px] font-semibold text-sky-800">New</span>}</div><h3 className="mt-2 break-words text-lg font-bold leading-snug text-[#0b2545] sm:text-xl">{item.title}</h3><p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600"><CalendarDays size={14} aria-hidden="true" />{dateLabel(item.created_at)}</p><div className="mt-4"><AuthorLabel item={item} /></div></div></div>
      <div className="mt-5 border-t border-slate-200/80 pt-4"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{longMessage && !expanded ? `${preview}…` : item.body}</p>{longMessage && <button type="button" aria-expanded={expanded} className="mt-3 rounded text-sm font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" onClick={() => setExpanded(value => !value)}>{expanded ? 'Read less' : 'Read more'}</button>}</div>
      {Number(item.author_id) === Number(currentUserId) && <div className="mt-5 border-t border-slate-200/80 pt-4"><button type="button" onClick={() => onEdit(item)} className="inline-flex min-h-10 items-center gap-1.5 rounded-xl border border-brand-100 bg-white px-3 text-xs font-bold text-brand-800 hover:bg-brand-50"><Pencil size={14} aria-hidden="true" />Edit your post</button></div>}
      <AnnouncementComments announcementId={item.id} canComment />
    </div>
  </article>;
}

function TenantAnnouncements({ announcements, pinned, regular, visible, query, search, onSearch, loading, error, message, onRefresh, loadedAt, canPost, postingProperty, formOpen, onToggleForm, form, setForm, editingId, busy, onSubmit, onCloseForm, currentUserId, onEdit }) {
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <PageBanner eyebrow="Community updates" title="Announcements" description="Share news and stay in the loop with your boarding house." action={<>{canPost && <button type="button" aria-expanded={formOpen} aria-controls="announcement-form" onClick={onToggleForm} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0b4350] hover:bg-teal-50"><Megaphone size={16} aria-hidden="true" />{formOpen ? 'Close form' : 'Post announcement'}</button>}<button type="button" className="bb-refresh-button" disabled={loading} onClick={onRefresh}><RefreshCw size={16} aria-hidden="true" />Refresh</button></>}>{!loading && <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">{announcements.length} {announcements.length === 1 ? 'notice' : 'notices'}</span>}</PageBanner>
    <Notice error={error} message={message} />
    {canPost && postingProperty && <p className="rounded-xl border border-brand-100 bg-white px-4 py-3 text-sm text-slate-600">Posting to <strong className="text-brand-800">{postingProperty}</strong></p>}
    {formOpen && <AnnouncementForm form={form} setForm={setForm} editingId={editingId} busy={busy} loading={loading} landlord={false} onSubmit={onSubmit} onClose={onCloseForm} />}
    {announcements.length >= 6 && <label className="relative block max-w-md text-sm font-medium text-slate-700"><span className="sr-only">Search announcements</span><Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" value={search} onChange={event => onSearch(event.target.value)} placeholder="Search announcements" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></label>}
    {loading ? <p role="status" className="text-sm text-slate-600">Loading announcements…</p> : !announcements.length ? <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"><EmptySection icon={Bell} title="No announcements yet" description={canPost ? 'Be the first to share an update with your boarding house.' : 'Community updates will appear here.'} /></div> : query && !visible.length ? <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No announcements match your search.</p> : <div className="space-y-8">
      {pinned.length > 0 && <section aria-labelledby="tenant-pinned-heading"><div className="mb-4 flex items-center gap-2"><Pin size={18} className="text-brand-700" aria-hidden="true" /><h2 id="tenant-pinned-heading" className="text-lg font-bold text-[#0b2545]">Important notices</h2></div><div className={`grid gap-4 ${pinned.length > 1 ? 'lg:grid-cols-2' : ''}`}>{pinned.map(item => <TenantNoticeCard key={item.id} item={item} loadedAt={loadedAt} currentUserId={currentUserId} onEdit={onEdit} />)}</div></section>}
      {regular.length > 0 && <section aria-labelledby="tenant-regular-heading"><div className="mb-4 flex items-center gap-2"><Bell size={18} className="text-brand-700" aria-hidden="true" /><h2 id="tenant-regular-heading" className="text-lg font-bold text-[#0b2545]">Latest announcements</h2></div><div className={`grid gap-4 ${regular.length > 1 ? 'lg:grid-cols-2' : ''}`}>{regular.map(item => <TenantNoticeCard key={item.id} item={item} loadedAt={loadedAt} currentUserId={currentUserId} onEdit={onEdit} />)}</div></section>}
    </div>}
  </div>;
}

export default function AnnouncementsPage() {
  const { user } = useAuth();
  const landlord = user.role === 'landlord';
  const [announcements, setAnnouncements] = useState([]);
  const [canPost, setCanPost] = useState(landlord);
  const [postingProperty, setPostingProperty] = useState(null);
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
    api.get('/announcements').then(({ data }) => { if (active) { setAnnouncements(data.announcements); setCanPost(data.can_post); setPostingProperty(data.posting_property); setLoadedAt(Date.now()); } })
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
      setCanPost(refreshed.data.can_post);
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
  const visible = query ? announcements.filter(item => [item.title, item.body, item.property_name, item.author, item.author_role].some(value => String(value || '').toLocaleLowerCase().includes(query))) : announcements;
  const pinned = visible.filter(item => item.pinned);
  const regular = visible.filter(item => !item.pinned);
  if (!landlord) return <TenantAnnouncements announcements={announcements} pinned={pinned} regular={regular} visible={visible} query={query} search={search} onSearch={setSearch} loading={loading} error={error} message={message} loadedAt={loadedAt} canPost={canPost} postingProperty={postingProperty} formOpen={formOpen} onToggleForm={formOpen ? closeForm : openNewForm} form={form} setForm={setForm} editingId={editingId} busy={busy} onSubmit={submitAnnouncement} onCloseForm={closeForm} currentUserId={user.id} onEdit={editAnnouncement} onRefresh={() => { setError(''); setLoading(true); setAttempt(n => n + 1); }} />;
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <PageBanner eyebrow="Community" title="Announcements" description="Share updates and reminders with tenants in your boarding house." action={<><button type="button" aria-expanded={formOpen} aria-controls="announcement-form" disabled={busy} className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#0b4350] transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50" onClick={formOpen ? closeForm : openNewForm}><Megaphone size={16} aria-hidden="true" />{formOpen ? 'Close form' : 'Post announcement'}</button><button type="button" className="bb-refresh-button" disabled={loading || busy || busyId !== null} onClick={() => { setError(''); setLoading(true); setAttempt(n => n + 1); }}><RefreshCw size={16} aria-hidden="true" />Refresh</button></>} />
    <Notice error={error} message={message} />
    {formOpen && <AnnouncementForm form={form} setForm={setForm} editingId={editingId} busy={busy} loading={loading} landlord onSubmit={submitAnnouncement} onClose={closeForm} />}
    {announcements.length >= 6 && <label className="relative block max-w-md text-sm font-medium text-slate-700"><span className="sr-only">Search announcements</span><Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" /><input type="search" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search announcements" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-11 pr-4 text-slate-900 shadow-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100" /></label>}
    {query && !visible.length && <p role="status" className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No announcements match your search.</p>}
    {(!query || visible.length > 0) &&
    <div className="grid items-start gap-5 xl:grid-cols-2">
      <section className="min-h-80 overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_rgba(16,55,68,0.08)]" aria-labelledby="pinned-heading"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-brand-100 bg-gradient-to-r from-[#e2f6ee] to-[#f4fbf8] px-5 py-5 sm:px-6"><div className="flex items-center gap-3"><span className="rounded-xl bg-brand-700 p-2.5 text-white shadow-sm"><Pin size={19} fill="currentColor" aria-hidden="true" /></span><div><h2 id="pinned-heading" className="text-lg font-bold text-[#0b2545]">Pinned notices</h2><p className="mt-1 text-sm text-slate-600">Important updates stay easy to find.</p></div></div><span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-brand-800 shadow-sm">{pinned.length} pinned</span></div><div className="p-5 sm:p-6">
        {loading ? <p role="status" className="text-sm text-slate-500">Loading notices…</p> : !pinned.length ? <EmptySection icon={Pin} title={query ? 'No matching pinned notices' : 'No pinned notices'} description={query ? 'Try another search.' : 'Pinned announcements will appear here.'} /> : <div className="space-y-4">{pinned.map(item => <AnnouncementCard key={item.id} item={item} landlord={landlord} currentUserId={user.id} busyId={busyId} busy={busy} onEdit={editAnnouncement} onTogglePin={togglePin} />)}</div>}
      </div></section>
      <section className="min-h-80 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_10px_30px_rgba(16,55,68,0.06)]" aria-labelledby="more-heading"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-5 sm:px-6"><div><h2 id="more-heading" className="text-lg font-bold text-slate-900">More announcements</h2><p className="mt-1 text-sm text-slate-600">Other posts from your boarding house.</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">{regular.length} posts</span></div><div className="p-5 sm:p-6">
        {loading ? <p role="status" className="text-sm text-slate-500">Loading announcements…</p> : !regular.length ? <EmptySection icon={Bell} title={query ? 'No matching announcements' : announcements.length ? 'No other announcements' : 'No announcements yet'} description={query ? 'Try another search.' : announcements.length ? 'All current notices are pinned.' : 'Use Post announcement above to share an update.'} /> : <div className="space-y-4">{regular.map(item => <AnnouncementCard key={item.id} item={item} landlord={landlord} currentUserId={user.id} busyId={busyId} busy={busy} onEdit={editAnnouncement} onTogglePin={togglePin} />)}</div>}
      </div></section>
    </div>}
  </div>;
}
