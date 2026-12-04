import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BedDouble, ChevronLeft, ChevronRight, ClipboardList, DoorOpen, MapPin, Search, Users } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { EmptySection, PageBanner, SectionCard } from '../components/AppUI';
import { Notice, buttonClass, inputClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import MyApplicationsSection from './MyApplicationsSection';
import ApplicationIdPreview from '../components/ApplicationIdPreview';

const input = inputClass;
const activeRoomMessage = 'You currently have an active room assignment. Please complete the move-out process before applying for another room.';

export default function AvailableRoomsPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get('tab') === 'applications' ? 'applications' : 'rooms';
  const setTab = value => setSearchParams(value === 'applications' ? { tab: 'applications' } : {});
  const [rooms, setRooms] = useState([]);
  const [eligibility, setEligibility] = useState(null);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(null);
  const [fileName, setFileName] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const [roomsResponse, eligibilityResponse] = await Promise.all([api.get('/applications/rooms'), api.get('/applications/eligibility')]);
    setRooms(roomsResponse.data);
    setEligibility(eligibilityResponse.data);
    if (!eligibilityResponse.data.can_apply) { setSelectedId(null); setForm(null); }
  }
  useEffect(() => {
    let active = true;
    Promise.all([api.get('/applications/rooms'), api.get('/applications/eligibility')]).then(([roomResponse, eligibilityResponse]) => {
      if (active) { setRooms(roomResponse.data); setEligibility(eligibilityResponse.data); }
    })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    const refreshOnFocus = () => {
      Promise.all([api.get('/applications/rooms'), api.get('/applications/eligibility')]).then(([roomResponse, eligibilityResponse]) => {
        if (active) {
          setRooms(roomResponse.data);
          setEligibility(eligibilityResponse.data);
          if (!eligibilityResponse.data.can_apply) { setSelectedId(null); setForm(null); }
        }
      }).catch(e => { if (active) setError(errorMessage(e)); });
    };
    window.addEventListener('focus', refreshOnFocus);
    return () => { active = false; window.removeEventListener('focus', refreshOnFocus); };
  }, []);

  function apply(room) {
    if (!eligibility?.can_apply) { setError(activeRoomMessage); return; }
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

  const matchingRooms = rooms.filter(room => `${room.room_number} ${room.property_name} ${room.address} ${room.description || ''} ${room.amenities || ''}`.toLowerCase().includes(query.trim().toLowerCase()));
  const openRooms = matchingRooms.filter(room => room.available_spaces > 0);
  const fullRooms = matchingRooms.filter(room => room.available_spaces <= 0);
  const visibleRooms = availableOnly ? openRooms : [...openRooms, ...fullRooms];
  const selectedRoom = rooms.find(room => room.id === selectedId);
  return <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <PageBanner eyebrow="Find a room" title="Explore rooms" description="See every room in your community. Rooms with open spaces appear first." />
    <Notice error={error} message={message} />
    <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-[0_8px_24px_rgba(11,37,69,0.06)]" aria-label="Room section">
      <button type="button" onClick={() => { setTab('rooms'); load().catch(e => setError(errorMessage(e))); }} aria-current={tab === 'rooms' ? 'page' : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${tab === 'rooms' ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-brand-800 hover:bg-brand-50'}`}><BedDouble size={17} aria-hidden="true" />Browse rooms</button>
      <button type="button" onClick={() => setTab('applications')} aria-current={tab === 'applications' ? 'page' : undefined} className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${tab === 'applications' ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-brand-800 hover:bg-brand-50'}`}><ClipboardList size={17} aria-hidden="true" />My applications</button>
    </div>
    {tab === 'applications' ? <MyApplicationsSection onBrowse={() => { setTab('rooms'); load().catch(e => setError(errorMessage(e))); }} /> : <>
    {eligibility && !eligibility.can_apply && <p role="status" className="rounded-2xl border border-brand-200 bg-brand-50 px-5 py-4 text-sm font-semibold text-brand-900">{activeRoomMessage}</p>}
    {selectedRoom && form && <SectionCard title={`Apply for Room ${selectedRoom.room_number}`} description={`${selectedRoom.property_name} · ${pesos(selectedRoom.monthly_rent)} per month`}>
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-xl border border-brand-100 bg-brand-50 p-4"><div className="grid h-16 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-white text-brand-700">{selectedRoom.photos?.[0] ? <img src={selectedRoom.photos[0]} alt="" className="h-full w-full object-cover" /> : <DoorOpen size={24} aria-hidden="true" />}</div><div className="min-w-0 flex-1"><p className="text-xs font-bold uppercase tracking-wide text-brand-800">Your selected room</p><p className="mt-1 font-bold text-[#0b2545]">Room {selectedRoom.room_number} · {pesos(selectedRoom.monthly_rent)} / month</p><p className="mt-1 text-sm text-slate-600">Send your details and valid ID. The landlord will review your application.</p></div></div>
      <form onSubmit={submit} className="rounded-2xl border border-brand-100 bg-[#f7fbfa] p-4 sm:p-6"><fieldset disabled={busy} className="space-y-5">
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
    <section aria-label="Find rooms" className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-gradient-to-r from-white to-[#f3faf8] p-4 shadow-[0_8px_22px_rgba(11,37,69,0.06)] sm:flex-row sm:items-end sm:justify-between sm:p-5"><div className="w-full sm:max-w-md"><label htmlFor="room-search" className="text-sm font-semibold text-[#0b2545]">Find a room</label><div className="relative mt-2"><Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" /><input id="room-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Search room, property, or amenity" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-brand-700 focus:ring-2 focus:ring-brand-100" /></div></div><label className="flex min-h-11 items-center gap-3 rounded-xl border border-brand-100 bg-brand-50 px-4 text-sm font-semibold text-brand-900"><input type="checkbox" checked={availableOnly} onChange={e => setAvailableOnly(e.target.checked)} className="h-4 w-4 accent-teal-700" />Available only</label></section>
    {!loading && <div role="status" className="flex flex-wrap gap-2 text-xs font-bold"><span className="rounded-full bg-brand-700 px-3 py-1.5 text-white">{openRooms.length} with open spaces</span>{!availableOnly && <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-slate-600">{fullRooms.length} currently full</span>}</div>}
    {loading ? <p role="status" className="text-sm text-slate-600">Loading rooms…</p> : !visibleRooms.length ? <EmptySection icon={DoorOpen} title={query ? 'No matching rooms' : 'No rooms to show'} description={query ? 'Try another room name, property, or amenity.' : availableOnly ? 'Turn off Available only to see full rooms.' : 'Check again later for new rooms.'} /> : <div className="space-y-8">{openRooms.length > 0 && <section aria-labelledby="open-rooms-heading"><h2 id="open-rooms-heading" className="mb-4 flex items-center gap-2 text-lg font-bold text-[#0b2545]"><DoorOpen size={20} className="text-brand-700" aria-hidden="true" />Rooms with open spaces</h2><div className="grid gap-5 lg:grid-cols-2">{openRooms.map(room => <RoomCard key={room.id} room={room} canApply={eligibility?.can_apply === true} onApply={() => apply(room)} />)}</div></section>}{!availableOnly && fullRooms.length > 0 && <section aria-labelledby="full-rooms-heading"><h2 id="full-rooms-heading" className="mb-1 text-lg font-bold text-[#0b2545]">Currently full</h2><p className="mb-4 text-sm text-slate-600">Explore these rooms even though applications are closed for now.</p><div className="grid gap-5 lg:grid-cols-2">{fullRooms.map(room => <RoomCard key={room.id} room={room} canApply={eligibility?.can_apply === true} onApply={() => apply(room)} />)}</div></section>}</div>}
    </>}
  </div>;
}

function RoomCard({ room, canApply, onApply }) {
  const [photoIndex, setPhotoIndex] = useState(0);
  const photos = room.photos || [];
  const amenities = (room.amenities || '').split(/[,\n]/).map(item => item.trim()).filter(Boolean);
  const available = room.available_spaces > 0;
  return <article className={`group overflow-hidden rounded-2xl border bg-white transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgba(11,37,69,0.14)] ${available ? 'border-brand-200 shadow-[0_8px_24px_rgba(11,37,69,0.08)]' : 'border-slate-200 shadow-sm'}`}>
    <div className="relative h-56 overflow-hidden bg-gradient-to-br from-brand-50 to-slate-200 sm:h-64">{photos.length ? <img src={photos[photoIndex]} alt={`Room ${room.room_number}, photo ${photoIndex + 1}`} className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]" /> : <div className="grid h-full place-items-center text-brand-700"><BedDouble size={42} aria-hidden="true" /></div>}
      <span className={`absolute left-4 top-4 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm ${available ? 'bg-white text-brand-800' : 'bg-[#0b2545]/90 text-white'}`}>{room.availability_status}</span>
      {photos.length > 1 && <div className="absolute inset-x-4 bottom-4 flex items-center justify-between"><button type="button" aria-label="Previous room photo" className="rounded-full bg-white/90 p-2 text-[#0b2545] shadow" onClick={() => setPhotoIndex((photoIndex - 1 + photos.length) % photos.length)}><ChevronLeft size={20} /></button><span className="rounded-full bg-[#0b2545]/80 px-3 py-1 text-xs font-semibold text-white">{photoIndex + 1} / {photos.length}</span><button type="button" aria-label="Next room photo" className="rounded-full bg-white/90 p-2 text-[#0b2545] shadow" onClick={() => setPhotoIndex((photoIndex + 1) % photos.length)}><ChevronRight size={20} /></button></div>}
    </div>
    <div className="space-y-4 p-5 sm:p-6"><div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="text-xl font-bold text-[#0b2545]">Room {room.room_number}</h2><p className="mt-1 text-sm text-slate-600">{room.property_name}</p></div><p className="text-xl font-bold text-brand-800">{pesos(room.monthly_rent)}<span className="block text-right text-xs font-medium text-slate-500">per month</span></p></div>
      <p className="flex items-start gap-2 text-sm text-slate-600"><MapPin size={16} className="mt-0.5 shrink-0 text-brand-700" aria-hidden="true" />{room.address}</p>
      <div className="grid gap-3 rounded-xl bg-brand-50/70 p-4 text-sm sm:grid-cols-2"><p className="flex items-center gap-2 font-medium text-brand-900"><Users size={17} className="text-brand-700" aria-hidden="true" />{room.capacity} capacity</p><p className="flex items-center gap-2 font-medium text-brand-900"><DoorOpen size={17} className="text-brand-700" aria-hidden="true" />{room.available_spaces} available</p></div>
      <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">{room.description || 'The landlord has not added a room description yet.'}</p>
      <div><p className="text-xs font-bold uppercase tracking-wide text-slate-500">Amenities</p><div className="mt-2 flex flex-wrap gap-2">{amenities.length ? amenities.map((item, index) => <span key={`${item}-${index}`} className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">{item}</span>) : <span className="text-sm text-slate-500">Not listed yet</span>}</div></div>
      <button type="button" disabled={!available || !canApply} onClick={onApply} className={`${buttonClass} min-h-11 w-full disabled:cursor-not-allowed`}>{!canApply ? 'Unavailable while assigned' : available ? 'Apply Now' : 'No spaces available'}</button>
    </div>
  </article>;
}
