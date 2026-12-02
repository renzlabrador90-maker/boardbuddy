import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { SectionCard } from './AppUI';

export default function ApplicationUpdates({ landlord }) {
  const [notifications, setNotifications] = useState([]);
  const [applications, setApplications] = useState([]);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [notices, records] = await Promise.all([api.get('/applications/notifications'), landlord ? api.get('/applications/landlord') : Promise.resolve(null)]);
        if (active) { setNotifications(notices.data); if (records) setApplications(records.data); setError(false); }
      } catch { if (active) setError(true); }
    }
    load();
    const timer = setInterval(load, 5000);
    return () => { active = false; clearInterval(timer); };
  }, [landlord]);
  const unread = notifications.filter(item => !item.read_at);
  const pending = applications.filter(item => item.status === 'Pending').slice(0, 5);
  if (error) return <p role="status" className="text-sm text-slate-600">Application updates are unavailable right now.</p>;
  if (landlord ? !pending.length : !unread.length) return null;
  async function markRead(id) {
    try { await api.patch(`/applications/notifications/${id}/read`); setNotifications(current => current.map(item => item.id === id ? { ...item, read_at: new Date().toISOString() } : item)); }
    catch { setError(true); }
  }
  return <SectionCard title={landlord ? 'Room applications' : 'Application updates'} description={landlord ? 'New requests waiting for your review.' : 'Updates from landlords about your room applications.'} action={<Link to={landlord ? '/applications' : '/available-rooms?tab=applications'} className="text-sm font-semibold text-brand-700 hover:underline">View all</Link>}>
    {landlord ? <div className="grid gap-3 md:grid-cols-2">{pending.map(item => <article key={item.id} className="rounded-xl border border-brand-100 bg-brand-50/70 p-4"><div className="flex items-start justify-between gap-3"><div><h3 className="font-semibold text-[#0b2545]">{item.full_name}</h3><p className="mt-1 text-sm text-slate-600">Room {item.room_number} · {item.property_name}</p></div>{unread.some(notice => notice.application_id === item.id) && <span className="rounded-full bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white">New</span>}</div><p className="mt-2 text-xs text-slate-500">Applied {new Date(item.created_at).toLocaleString()}</p><Link to={`/applications?view=${item.id}`} className="mt-3 inline-flex min-h-10 items-center rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800">Quick View</Link></article>)}</div>
      : <div className="space-y-3">{unread.map(notice => <div key={notice.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-100 bg-brand-50/70 p-4"><div><p className="text-sm font-semibold text-[#0b2545]">{notice.message}</p><p className="mt-1 text-xs text-slate-500">{new Date(notice.created_at).toLocaleString()}</p></div><div className="flex gap-2"><Link to="/available-rooms?tab=applications" className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white">View</Link><button type="button" className="rounded-xl border border-brand-200 bg-white px-4 py-2 text-sm font-medium text-brand-800" onClick={() => markRead(notice.id)}>Mark read</button></div></div>)}</div>}
  </SectionCard>;
}
