import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BedDouble, ChevronLeft, ChevronRight, DoorOpen, MapPin, Users, Wallet } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, PageBanner, SectionCard } from '../components/AppUI';
import { Notice, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import MyApplicationsSection from './MyApplicationsSection';
import ApplicationIdPreview from '../components/ApplicationIdPreview';

const input = 'mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

export default function AvailableRoomsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'applications' ? 'applications' : 'rooms';
  const setTab = value => setSearchParams(value === 'applications' ? { tab: 'applications' } : {});
  const [rooms, setRooms] = useState([]);
  const [showAll, setShowAll] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() { setRooms((await api.get('/applications/rooms')).data); }
  useEffect(() => {
    let active = true;
    api.get('/applications/rooms').then(({ data }) => { if (active) setRooms(data); })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function apply(room) {
    setSelectedId(room.id);
    setForm({ full_name: user.full_name || '', contact_number: user.phone || '', email: user.email || '', notes: '', valid_id: null });
    setFileName(''); setError(''); setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  async function chooseId(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'application/pdf'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setError('Choose a JPEG, PNG, or PDF ID under 2 MB.'); return;
    }
    try {
      const value = await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = reject; reader.readAsDataURL(file); });
      setForm(current => ({ ...current, valid_id: value })); setFileName(file.name); setError('');
    } catch { setError('This ID file could not be opened.'); }
  }
  async function submit(event) {
    event.preventDefault();
    if (!form.valid_id) { setError('Upload a valid ID before submitting.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const { data } = await api.post('/applications', { ...form, room_id: selectedId });
      setSelectedId(null); setForm(null); setFileName('');
      setMessage(data.message);
      setTab('applications');
      try { await load(); } catch { /* The submitted application is already saved. */ }
    } catch (e) { setError(errorMessage(e)); }
    finally { setBusy(false); }
  }

  const visibleRooms = showAll ? rooms : rooms.filter(room => room.available_spaces > 0);
  const selectedRoom = rooms.find(room => room.id === selectedId);
  return <div className="space-y-6">
    <PageBanner eyebrow="Find a room" title="Available rooms" description="Explore rooms, apply, and track your applications in one place." />
    <Notice error={error} message={message} />
    <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3" aria-label="Room section">
      <button type="button" onClick={() => setTab('rooms')} aria-current={tab === 'rooms' ? 'page' : undefined} className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold ${tab === 'rooms' ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-brand-800 hover:bg-brand-50'}`}>Browse rooms</button>
      <button type="button" onClick={() => setTab('applications')} aria-current={tab === 'applications' ? 'page' : undefined} className={`min-h-11 rounded-xl px-5 py-2.5 text-sm font-bold ${tab === 'applications' ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-brand-800 hover:bg-brand-50'}`}>My applications</button>
    </div>
    {tab === 'applications' ? <MyApplicationsSection onBrowse={() => setTab('rooms')} /> : <>
    {selectedRoom && form && <SectionCard title={`Apply for Room ${selectedRoom.room_number}`} description={`${selectedRoom.property_name} · ${pesos(selectedRoom.monthly_rent)} per month`}>
      <form onSubmit={submit}><fieldset disabled={busy} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700">Full name<input className={input} required maxLength={150} value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} /></label>
          <label className="text-sm font-medium text-slate-700">Contact number<input className={input} type="tel" required maxLength={30} value={form.contact_number} onChange={e => setForm({ ...form, contact_number: e.target.value })} /></label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">Email address <span className="font-normal text-slate-500">(optional)</span><input className={input} type="email" maxLength={255} value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></label>
        </div>
        <div><p className="text-sm font-medium text-slate-700">Valid ID</p><label className={`${buttonClass} mt-2 inline-flex min-h-11 cursor-pointer items-center px-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-700`}>Choose ID<input className="sr-only" type="file" accept="image/jpeg,image/png,application/pdf" onChange={chooseId} /></label><span className="ml-3 text-sm text-slate-600">{fileName || 'No file chosen'}</span><p className="mt-2 text-xs text-slate-500">JPEG, PNG, or PDF under 2 MB. Only you and this landlord can view it.</p><ApplicationIdPreview value={form.valid_id} fileName={fileName} disabled={busy} onRemove={() => { setForm(current => ({ ...current, valid_id: null })); setFileName(''); setError(''); }} /></div>
        <label className="block text-sm font-medium text-slate-700">Additional notes <span className="font-normal text-slate-500">(optional)</span><textarea className={`${input} min-h-28`} maxLength={2000} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} placeholder="Anything the landlord should know?" /></label>
        <div className="flex flex-wrap gap-3"><button className={`${buttonClass} min-h-11 px-6`}>{busy ? 'Sending…' : 'Submit application'}</button><button type="button" className={`${secondaryClass} min-h-11`} onClick={() => { setSelectedId(null); setForm(null); setError(''); }}>Cancel</button></div>
      </fieldset></form>
    </SectionCard>}
    <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-slate-600">{loading ? 'Loading rooms…' : `${visibleRooms.length} ${showAll ? 'rooms' : 'available rooms'}`}</p><label className="flex items-center gap-2 text-sm font-medium text-slate-700"><input type="checkbox" checked={showAll} onChange={e => setShowAll(e.target.checked)} className="accent-teal-700" />Show full and reserved rooms</label></div>
    {loading ? <p role="status" className="text-sm text-slate-600">Loading rooms…</p> : !visibleRooms.length ? <EmptySection icon={DoorOpen} title="No available rooms right now" description="Check again later or show full and reserved rooms." /> : <div className="grid gap-5 lg:grid-cols-2">{visibleRooms.map(room => <RoomCard key={room.id} room={room} onApply={() => apply(room)} />)}</div>}
    </>}
  </div>;
}

function RoomCard({ room, onApply }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = room.photos || [];
  const amenities = (room.amenities || '').split(/[,\n]/).map(item => item.trim()).filter(Boolean);
  const available = room.available_spaces > 0;
  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(11,37,69,0.08)]">
    <div className="relative h-56 bg-gradient-to-br from-brand-50 to-slate-200 sm:h-64">{photos.length ? <img src={photos[photoIndex]} alt={`Room ${room.room_number}, photo ${photoIndex + 1}`} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-brand-700"><BedDouble size={42} aria-hidden="true" /></div>}
      {photos.length > 1 && <div className="absolute inset-x-4 bottom-4 flex items-center justify-between"><button type="button" aria-label="Previous room photo" className="rounded-full bg-white/90 p-2 text-[#0b2545] shadow" onClick={() => setPhotoIndex((photoIndex - 1 + photos.length) % photos.length)}><ChevronLeft size={20} /></button><span className="rounded-full bg-[#0b2545]/80 px-3 py-1 text-xs font-semibold text-white">{photoIndex + 1} / {photos.length}</span><button type="button" aria-label="Next room photo" className="rounded-full bg-white/90 p-2 text-[#0b2545] shadow" onClick={() => setPhotoIndex((photoIndex + 1) % photos.length)}><ChevronRight size={20} /></button></div>}
    </div>
    <div className="space-y-4 p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold text-[#0b2545]">Room {room.room_number}</h2><p className="mt-1 text-sm text-slate-600">{room.property_name}</p></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${available ? 'bg-brand-100 text-brand-800' : 'bg-slate-100 text-slate-700'}`}>{room.availability_status}</span></div>
      <p className="flex items-start gap-2 text-sm text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />{room.address}</p>
      <div className="grid gap-3 rounded-xl bg-brand-50/60 p-4 text-sm sm:grid-cols-3"><p className="flex items-center gap-2"><Wallet size={17} className="text-brand-700" aria-hidden="true" /><strong>{pesos(room.monthly_rent)}</strong><span className="text-slate-500">/ mo</span></p><p className="flex items-center gap-2"><Users size={17} className="text-brand-700" aria-hidden="true" />{room.capacity} capacity</p><p className="flex items-center gap-2"><DoorOpen size={17} className="text-brand-700" aria-hidden="true" />{room.available_spaces} available</p></div>
      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{room.description || 'The landlord has not added a room description yet.'}</p>
      <div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Amenities</p><div className="mt-2 flex flex-wrap gap-2">{amenities.length ? amenities.map((item, index) => <span key={`${item}-${index}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{item}</span>) : <span className="text-sm text-slate-500">Not listed yet</span>}</div></div>
      <button type="button" disabled={!available} onClick={onApply} className={`${buttonClass} min-h-11 w-full disabled:cursor-not-allowed`}>{available ? 'Apply Now' : 'No spaces available'}</button>
    </div>
  </article>;
}
