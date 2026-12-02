import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, DoorOpen, Edit3, Plus, Users } from 'lucide-react';
import api from '../services/api';
import { EmptySection, SectionCard } from '../components/AppUI';
import { Field, Notice, PhotoInput, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

const blank = { room_number: '', capacity: 1, monthly_rent: '', description: '', amenities: '', photo: null, gallery: [] };
const fieldClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function load() {
    const { data } = await api.get('/rooms');
    setRooms(data);
  }

  useEffect(() => {
    let active = true;
    api.get('/rooms')
      .then(({ data }) => { if (active) setRooms(data); })
      .catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      await api[form.id ? 'put' : 'post']('/rooms' + (form.id ? '/' + form.id : ''), form);
      setForm(null);
      await load();
      setMessage('Room saved.');
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const change = (key, value) => setForm(current => ({ ...current, [key]: value }));
  const occupiedSpaces = rooms.reduce((total, room) => total + Number(room.occupied || 0), 0);
  const totalSpaces = rooms.reduce((total, room) => total + Number(room.capacity || 0) - Number(room.reserved || 0), 0);

  function edit(room) {
    setForm({ ...room, description: room.description || '', amenities: room.amenities || '', gallery: room.gallery || [] });
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-5 rounded-[24px] bg-gradient-to-r from-[#0b2545] via-[#0b4350] to-[#0e766f] p-6 text-white shadow-[0_14px_30px_rgba(11,37,69,0.15)] sm:p-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-100">Property</p>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">Rooms</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-white/85">Manage room details, photos, rent, and available spaces.</p>
        <Link to="/property" className="mt-3 inline-block text-sm font-semibold text-teal-100 underline underline-offset-4 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">View boarding house rules</Link>
      </div>
      <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-brand-800 shadow-sm transition hover:bg-teal-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:opacity-50" style={{ color: '#115e59' }} onClick={() => { setForm({ ...blank }); setError(''); setMessage(''); }} disabled={busy}>
        <Plus size={18} aria-hidden="true" />Add room
      </button>
    </header>

    <Notice error={error} message={message} />

    {form && <SectionCard title={form.id ? `Edit Room ${form.room_number}` : 'Add a room'} description="Enter the room details and save your changes.">
      <form onSubmit={save}>
        <fieldset disabled={busy} className="space-y-5">
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Room number or name" className={fieldClass} required maxLength={30} value={form.room_number} onChange={e => change('room_number', e.target.value)} />
            <Field label="Capacity (tenants)" className={fieldClass} type="number" min="1" max="255" required value={form.capacity} onChange={e => change('capacity', e.target.value)} />
            <Field label="Monthly rent (PHP)" className={fieldClass} type="number" min="0" max="99999999.99" step="0.01" required value={form.monthly_rent} onChange={e => change('monthly_rent', e.target.value)} />
          </div>
          <div className="grid gap-5 md:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">Room description<textarea className={`${fieldClass} min-h-28`} maxLength={3000} value={form.description} onChange={e => change('description', e.target.value)} placeholder="Describe the room, layout, and what makes it comfortable." /></label>
            <label className="text-sm font-medium text-slate-700">Amenities<textarea className={`${fieldClass} min-h-28`} maxLength={2000} value={form.amenities} onChange={e => change('amenities', e.target.value)} placeholder="Wi-Fi, private bathroom, air conditioning..." /><span className="mt-1 block text-xs text-slate-500">Separate amenities with commas.</span></label>
          </div>
          <div className="max-w-xl">
            <PhotoInput label="Main room photo" value={form.photo} onChange={value => change('photo', value)} onError={setError} disabled={busy} primaryButton />
          </div>
          <GalleryInput photos={form.gallery} disabled={busy} onChange={value => change('gallery', value)} onError={setError} />
          <div className="flex flex-wrap gap-3 border-t border-slate-100 pt-5">
            <button type="submit" className={`${buttonClass} min-h-11 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>{busy ? 'Saving…' : 'Save room'}</button>
            <button type="button" className={`${secondaryClass} min-h-11`} onClick={() => setForm(null)}>Cancel</button>
          </div>
        </fieldset>
      </form>
    </SectionCard>}

    {!loading && rooms.length > 0 && <div className="grid gap-4 sm:grid-cols-3">
      <RoomSummary icon={DoorOpen} label="Total rooms" value={rooms.length} tone="bg-gradient-to-br from-[#d8f2eb] to-[#effaf5] text-[#185b4b]" />
      <RoomSummary icon={Users} label="Occupied spaces" value={occupiedSpaces} tone="bg-gradient-to-br from-[#dceef8] to-[#f0f8fc] text-[#214c69]" />
      <RoomSummary icon={BedDouble} label="Available spaces" value={Math.max(0, totalSpaces - occupiedSpaces)} tone="bg-gradient-to-br from-[#e7ecf8] to-[#f5f7fc] text-[#344b70]" />
    </div>}

    {loading ? <p role="status" className="text-sm text-slate-600">Loading rooms…</p> : rooms.length === 0
      ? <EmptySection icon={DoorOpen} title="No rooms added yet" description="Save your boarding house details, then add your first room." />
      : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{rooms.map(room => <RoomCard key={room.id} room={room} onEdit={() => edit(room)} busy={busy} />)}</div>}
  </div>;
}

function RoomSummary({ icon: Icon, label, value, tone }) {
  return <div className={`flex items-center justify-between gap-4 rounded-2xl border border-white p-4 shadow-sm ${tone}`}>
    <div><p className="text-sm font-medium">{label}</p><p className="mt-1 text-3xl font-bold">{value}</p></div>
    <span className="rounded-xl bg-white/70 p-3"><Icon size={22} aria-hidden="true" /></span>
  </div>;
}

function RoomCard({ room, onEdit, busy }) {
  const capacity = Math.max(1, Number(room.capacity) || 1);
  const occupied = Math.max(0, Number(room.occupied) || 0);
  const reserved = Math.max(0, Number(room.reserved) || 0);
  const available = Math.max(0, capacity - occupied - reserved);
  const status = available === 0 ? reserved ? 'Reserved' : 'Full' : occupied === 0 ? 'Vacant' : 'Partly occupied';
  const statusClass = status === 'Full' ? 'bg-[#0b2545] text-white' : status === 'Reserved' ? 'bg-amber-100 text-amber-800' : status === 'Vacant' ? 'bg-[#e1f7ee] text-[#145b43]' : 'bg-[#e3f2fa] text-[#24506c]';

  return <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(11,37,69,0.06)] transition hover:-translate-y-0.5 hover:shadow-md">
    <div className="h-44 overflow-hidden bg-gradient-to-br from-brand-50 to-[#e7eff7]" style={{ height: '11rem' }}>
      {room.photo ? <img src={room.photo} alt={`Room ${room.room_number}`} className="block h-full w-full object-cover" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div className="flex h-full flex-col items-center justify-center gap-2 text-brand-700"><DoorOpen size={31} aria-hidden="true" /><span className="text-sm font-medium">No room photo</span></div>}
    </div>
    <div className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-lg font-bold text-[#0b2545]">Room {room.room_number}</h2>
        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${statusClass}`}>{status}</span>
      </div>
      <p className="mt-1 text-sm text-slate-600"><span className="text-xl font-bold text-brand-800">{pesos(room.monthly_rent)}</span> / month</p>
      {room.description && <p className="mt-3 line-clamp-2 text-sm leading-6 text-slate-600">{room.description}</p>}
      {room.amenities && <p className="mt-2 line-clamp-2 text-xs text-brand-800">{room.amenities}</p>}
      <div className="mt-5 rounded-xl bg-brand-50/70 p-4">
        <div className="flex items-center justify-between gap-3 text-sm"><span className="font-medium text-slate-700">Occupancy</span><span className="font-bold text-[#0b2545]">{occupied} / {capacity}</span></div>
        <div role="progressbar" aria-label={`Room ${room.room_number} occupancy`} aria-valuenow={Math.min(occupied, capacity)} aria-valuemin={0} aria-valuemax={capacity} className="mt-3 overflow-hidden rounded-full" style={{ height: '0.5rem', backgroundColor: '#dbeae6' }}>
          <div className="rounded-full" style={{ width: `${Math.min(100, occupied / capacity * 100)}%`, height: '100%', backgroundColor: '#0f766e' }} />
        </div>
        <p className="mt-2 text-xs font-medium text-slate-600">{available === 0 ? 'No spaces available' : `${available} ${available === 1 ? 'space' : 'spaces'} available`}</p>
        {reserved > 0 && <p className="mt-1 text-xs font-medium text-amber-800">{reserved} waiting for tenant acceptance</p>}
      </div>
      <button type="button" className={`${buttonClass} mt-5 inline-flex min-h-11 items-center gap-2 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`} disabled={busy} onClick={onEdit}><Edit3 size={16} aria-hidden="true" />Edit room</button>
    </div>
  </article>;
}

function GalleryInput({ photos, disabled, onChange, onError }) {
  async function add(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    if (photos.length + files.length > 4 || files.some(file => !['image/jpeg', 'image/png'].includes(file.type) || file.size > 2 * 1024 * 1024)) {
      onError('Choose up to four extra JPEG or PNG photos under 2 MB each.');
      return;
    }
    try {
      const added = await Promise.all(files.map(file => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      })));
      onError('');
      onChange([...photos, ...added]);
    } catch { onError('One of the photos could not be opened.'); }
  }
  return <div className="space-y-3"><p className="text-sm font-medium text-slate-700">More room photos</p>
    <div className="flex flex-wrap gap-3">{photos.map((photo, index) => <div key={index} className="relative"><img src={photo} alt={`Extra room photo ${index + 1}`} className="h-28 w-36 rounded-xl border border-slate-200 object-cover" /><button type="button" disabled={disabled} className="mt-1 block text-xs font-semibold text-red-700 hover:underline disabled:opacity-50" onClick={() => onChange(photos.filter((_, item) => item !== index))}>Remove photo</button></div>)}</div>
    {photos.length < 4 && <label className={`${buttonClass} inline-flex min-h-11 cursor-pointer items-center px-5 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-brand-700`}>Add photos<input type="file" accept="image/jpeg,image/png" multiple disabled={disabled} onChange={add} className="sr-only" /></label>}
    <p className="text-xs text-slate-500">Up to four extra photos. JPEG or PNG, under 2 MB each.</p>
  </div>;
}
