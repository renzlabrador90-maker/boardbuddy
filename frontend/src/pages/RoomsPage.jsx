import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BedDouble, CalendarDays, ChevronLeft, ChevronRight, DoorOpen, Edit3, Mail, Phone, Plus, Search, Trash2, Users, X } from 'lucide-react';
import api from '../services/api';
import { EmptySection, SectionCard } from '../components/AppUI';
import { Field, Notice, PhotoInput, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

const blank = { room_number: '', capacity: 1, monthly_rent: '', description: '', amenities: '', photo: null, gallery: [] };
const fieldClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';

export default function RoomsPage() {
  const [rooms, setRooms] = useState([]);
  const [form, setForm] = useState(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All rooms');
  const [selectedRoomId, setSelectedRoomId] = useState(null);
  const [assignedTenants, setAssignedTenants] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const detailsRequestRef = useRef(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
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
  const visibleRooms = rooms.filter(room => {
    const available = Number(room.capacity) - Number(room.occupied || 0) - Number(room.reserved || 0);
    const statusMatches = statusFilter === 'All rooms' || (statusFilter === 'Spaces available' ? available > 0 : available <= 0);
    return statusMatches && `${room.room_number} ${room.description || ''} ${room.amenities || ''}`.toLowerCase().includes(query.trim().toLowerCase());
  });
  const selectedRoom = rooms.find(room => room.id === selectedRoomId);

  function edit(room) {
    setForm({ ...room, description: room.description || '', amenities: room.amenities || '', gallery: room.gallery || [] });
    setError('');
    setMessage('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function view(room) {
    const requestId = ++detailsRequestRef.current;
    setSelectedRoomId(room.id);
    setAssignedTenants([]);
    setDetailsLoading(true);
    setDetailsError('');
    try {
      const { data } = await api.get('/tenants');
      if (requestId === detailsRequestRef.current) setAssignedTenants(data.tenants.filter(tenant => Number(tenant.room_id) === Number(room.id)));
    } catch (e) {
      if (requestId === detailsRequestRef.current) setDetailsError(errorMessage(e));
    } finally {
      if (requestId === detailsRequestRef.current) setDetailsLoading(false);
    }
  }

  function closeDetails() {
    detailsRequestRef.current += 1;
    setSelectedRoomId(null);
  }

  async function deleteRoom() {
    if (!deleteTarget) return;
    setBusy(true);
    setDeleteError('');
    try {
      const { data } = await api.delete(`/rooms/${deleteTarget.id}`);
      setRooms(current => current.filter(room => room.id !== deleteTarget.id));
      setDeleteTarget(null);
      setMessage(data.message);
      setError('');
      if (selectedRoomId === deleteTarget.id) closeDetails();
    } catch (e) {
      setDeleteError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete(room) {
    setDeleteError('');
    setDeleteTarget(room);
  }

  return <div className="mx-auto max-w-6xl space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <header className="flex flex-wrap items-end justify-between gap-5 rounded-[24px] bg-gradient-to-r from-[#0b2545] via-[#0d4551] to-[#087b72] p-6 text-white shadow-[0_14px_30px_rgba(11,37,69,0.15)] sm:p-8 lg:p-9">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-100">Property</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-[2.15rem]">Rooms</h1>
        <p className="mt-2 max-w-2xl text-[15px] leading-6 text-white/90">Manage room details, photos, rent, and available spaces.</p>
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
      <RoomSummary icon={DoorOpen} label="Total rooms" value={rooms.length} hint="Rooms in your property" tone="from-[#0b2545] to-[#174b68]" />
      <RoomSummary icon={Users} label="Occupied spaces" value={occupiedSpaces} hint="Current tenant spaces" tone="from-[#0b625e] to-[#0b9185]" />
      <RoomSummary icon={BedDouble} label="Available spaces" value={Math.max(0, totalSpaces - occupiedSpaces)} hint="Open for new tenants" tone="from-[#24506c] to-[#347d8a]" />
    </div>}

    {!loading && rooms.length > 0 && <section aria-label="Find rooms" className="rounded-2xl border border-brand-100 bg-white p-5 shadow-[0_10px_24px_rgba(11,37,69,0.06)] sm:p-6"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-[#0b2545]">Find a room</h2><p className="mt-1 text-sm text-slate-600">Search by room name or amenity, then filter by availability.</p></div><p role="status" className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-bold text-brand-800">Showing {visibleRooms.length} of {rooms.length}</p></div><div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(12rem,16rem)]"><label htmlFor="managed-room-search" className="block text-sm font-semibold text-[#0b2545]">Search rooms<div className="relative mt-2"><Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-brand-700" aria-hidden="true" /><input id="managed-room-search" type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Room name or amenity" className="min-h-12 w-full rounded-xl border border-slate-300 bg-[#f8fbfa] py-3 pl-11 pr-4 text-sm font-normal text-slate-900 outline-none transition hover:border-brand-300 focus:border-brand-700 focus:bg-white focus:ring-2 focus:ring-brand-100" /></div></label><label className="block text-sm font-semibold text-[#0b2545]">Availability<select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-[#f8fbfa] px-4 text-sm font-normal text-slate-900 outline-none transition hover:border-brand-300 focus:border-brand-700 focus:bg-white focus:ring-2 focus:ring-brand-100"><option>All rooms</option><option>Spaces available</option><option>Full or reserved</option></select></label></div></section>}

    {loading ? <p role="status" className="text-sm text-slate-600">Loading rooms…</p> : rooms.length === 0
      ? <EmptySection icon={DoorOpen} title="No rooms added yet" description="Save your boarding house details, then add your first room." />
      : visibleRooms.length === 0 ? <EmptySection icon={Search} title="No matching rooms" description="Try another room name, amenity, or availability filter." />
      : <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{visibleRooms.map(room => <RoomCard key={room.id} room={room} onView={() => view(room)} onEdit={() => edit(room)} onDelete={() => confirmDelete(room)} busy={busy} />)}</div>}
    {selectedRoom && <RoomDetailsDialog room={selectedRoom} tenants={assignedTenants} loading={detailsLoading} error={detailsError} onClose={closeDetails} onEdit={() => { closeDetails(); edit(selectedRoom); }} onDelete={() => { closeDetails(); confirmDelete(selectedRoom); }} onRetry={() => view(selectedRoom)} />}
    {deleteTarget && <DeleteRoomDialog room={deleteTarget} busy={busy} error={deleteError} onClose={() => setDeleteTarget(null)} onConfirm={deleteRoom} />}
  </div>;
}

function RoomSummary({ icon: Icon, label, value, hint, tone }) {
  return <div className={`relative flex min-h-36 items-start justify-between gap-4 overflow-hidden rounded-2xl bg-gradient-to-br p-5 text-white shadow-[0_12px_26px_rgba(11,37,69,0.14)] ${tone}`}>
    <div className="relative z-10"><p className="text-sm font-semibold text-white/90">{label}</p><p className="mt-2 text-3xl font-bold tracking-tight">{value}</p><p className="mt-1 text-xs text-white/80">{hint}</p></div>
    <span className="relative z-10 rounded-xl border border-white/20 bg-white/15 p-3"><Icon size={22} aria-hidden="true" /></span>
  </div>;
}

function RoomCard({ room, onView, onEdit, onDelete, busy }) {
  const capacity = Math.max(1, Number(room.capacity) || 1);
  const occupied = Math.max(0, Number(room.occupied) || 0);
  const reserved = Math.max(0, Number(room.reserved) || 0);
  const available = Math.max(0, capacity - occupied - reserved);
  const status = available === 0 ? reserved ? 'Reserved' : 'Full' : occupied === 0 ? 'Vacant' : 'Partly occupied';
  const statusClass = status === 'Full' ? 'bg-[#0b2545] text-white' : status === 'Reserved' ? 'bg-amber-100 text-amber-800' : status === 'Vacant' ? 'bg-[#e1f7ee] text-[#145b43]' : 'bg-[#e3f2fa] text-[#24506c]';

  return <article className="group relative overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_8px_24px_rgba(11,37,69,0.06)] transition-[box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:shadow-[0_16px_32px_rgba(11,37,69,0.13)] focus-within:ring-2 focus-within:ring-brand-600">
    <div className="relative h-56 overflow-hidden bg-[#0b2545]">
      {room.photo ? <><img src={room.photo} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-45 blur-xl" /><img src={room.photo} alt={`Room ${room.room_number}`} className="relative block h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.025]" /></> : <div className="flex h-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#0b2545] to-[#0b625e] text-white"><DoorOpen size={31} aria-hidden="true" /><span className="text-sm font-medium">No room photo</span></div>}
      <span className={`absolute left-4 top-4 rounded-full px-3 py-1 text-xs font-bold shadow-sm ${statusClass}`}>{status}</span>
      {room.photo && <span className="absolute right-4 top-4 rounded-full bg-[#0b2545]/80 px-3 py-1 text-xs font-semibold text-white">{1 + (room.gallery?.length || 0)} {1 + (room.gallery?.length || 0) === 1 ? 'photo' : 'photos'}</span>}
    </div>
    <div className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="min-w-0 break-words text-lg font-bold text-[#0b2545]">Room {room.room_number}</h2>
        <span className="text-xs font-semibold text-slate-500">{available} {available === 1 ? 'space' : 'spaces'} open</span>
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
      <p className="mt-4 text-sm font-semibold text-brand-800">View room details and assigned tenants →</p>
      <button type="button" aria-label={`View Room ${room.room_number} details and assigned tenants`} disabled={busy} onClick={onView} className="absolute inset-0 z-10 w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-brand-700"><span className="sr-only">View room details</span></button>
      <div className="relative z-20 mt-5 grid grid-cols-2 gap-2"><button type="button" className={`${buttonClass} min-h-11 gap-2 px-3`} disabled={busy} onClick={onEdit}><Edit3 size={16} aria-hidden="true" />Edit room</button><button type="button" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-bold text-red-700 transition hover:border-red-300 hover:bg-red-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 disabled:cursor-not-allowed disabled:opacity-50" disabled={busy || Boolean(room.has_history)} title={room.has_history ? 'Rooms with tenant, invitation, or application history cannot be deleted.' : undefined} onClick={onDelete}><Trash2 size={16} aria-hidden="true" />Delete</button></div>
      {room.has_history && <p className="mt-2 text-xs text-slate-500">Deletion is unavailable because this room has related records.</p>}
    </div>
  </article>;
}

function RoomDetailsDialog({ room, tenants, loading, error, onClose, onEdit, onDelete, onRetry }) {
  const dialogRef = useRef(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  const photos = [room.photo, ...(room.gallery || [])].filter(Boolean);
  const capacity = Math.max(1, Number(room.capacity) || 1);
  const occupied = Math.max(0, Number(room.occupied) || 0);
  const reserved = Math.max(0, Number(room.reserved) || 0);
  const available = Math.max(0, capacity - occupied - reserved);
  const status = available === 0 ? reserved ? 'Reserved' : 'Full' : occupied === 0 ? 'Vacant' : 'Partly occupied';
  const amenities = (room.amenities || '').split(/[,\n]/).map(item => item.trim()).filter(Boolean);

  return <dialog ref={dialogRef} onClose={onClose} aria-labelledby="room-details-title" className="m-auto max-h-[90vh] w-[min(94vw,1020px)] max-w-none overflow-y-auto rounded-[24px] border border-slate-200 bg-white p-0 text-slate-800 shadow-2xl backdrop:bg-[#0b2545]/75">
    <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 sm:px-7">
      <div><p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">Room details</p><h2 id="room-details-title" className="mt-1 text-2xl font-bold text-[#0b2545]">Room {room.room_number}</h2></div>
      <div className="flex items-center gap-2"><button type="button" className={`${buttonClass} min-h-10 gap-2`} onClick={onEdit}><Edit3 size={16} aria-hidden="true" />Edit room</button><button type="button" disabled={Boolean(room.has_history)} title={room.has_history ? 'Rooms with related records cannot be deleted.' : undefined} onClick={onDelete} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3 text-sm font-bold text-red-700 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"><Trash2 size={16} aria-hidden="true" />Delete</button><button type="button" aria-label="Close room details" className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-[#0b2545] transition hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-brand-700" onClick={() => dialogRef.current?.close()}><X size={19} aria-hidden="true" /></button></div>
    </div>
    <div className="space-y-6 p-5 sm:p-7">
      <div className="overflow-hidden rounded-2xl bg-[#0b2545]">
        {photos.length ? <div className="relative isolate overflow-hidden"><img src={photos[photoIndex]} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full scale-110 object-cover opacity-50 blur-2xl" /><img src={photos[photoIndex]} alt={`Room ${room.room_number}, photo ${photoIndex + 1}`} className="relative z-10 h-64 w-full object-contain sm:h-96" />{photos.length > 1 && <div className="absolute inset-x-4 bottom-4 z-20 flex items-center justify-between"><button type="button" aria-label="Previous room photo" onClick={() => setPhotoIndex((photoIndex - 1 + photos.length) % photos.length)} className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#0b2545] shadow transition hover:scale-105"><ChevronLeft size={20} /></button><span className="rounded-full bg-[#0b2545]/85 px-3 py-1 text-xs font-bold text-white">{photoIndex + 1} / {photos.length}</span><button type="button" aria-label="Next room photo" onClick={() => setPhotoIndex((photoIndex + 1) % photos.length)} className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#0b2545] shadow transition hover:scale-105"><ChevronRight size={20} /></button></div>}</div> : <div className="grid h-56 place-items-center text-white/85"><div className="text-center"><DoorOpen size={36} className="mx-auto" aria-hidden="true" /><p className="mt-2 text-sm">No room photo yet</p></div></div>}
      </div>
      {photos.length > 1 && <div className="flex gap-2 overflow-x-auto pb-1" aria-label="Room photo gallery">{photos.map((photo, index) => <button key={index} type="button" aria-label={`View photo ${index + 1}`} aria-current={photoIndex === index ? 'true' : undefined} onClick={() => setPhotoIndex(index)} className={`h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 ${photoIndex === index ? 'border-brand-700 shadow-md' : 'border-transparent'}`}><img src={photo} alt="" className="h-full w-full object-cover" /></button>)}</div>}
      <div className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl bg-brand-50 p-4"><p className="text-xs font-bold uppercase tracking-wide text-brand-800">Monthly rent</p><p className="mt-2 text-xl font-bold text-[#0b2545]">{pesos(room.monthly_rent)}</p></div><div className="rounded-xl bg-[#edf4fa] p-4"><p className="text-xs font-bold uppercase tracking-wide text-[#24506c]">Occupancy</p><p className="mt-2 text-xl font-bold text-[#0b2545]">{occupied} / {capacity}</p></div><div className="rounded-xl bg-[#f0f4fb] p-4"><p className="text-xs font-bold uppercase tracking-wide text-[#344b70]">Availability</p><p className="mt-2 text-lg font-bold text-[#0b2545]">{status}</p><p className="text-xs text-slate-600">{available} open · {reserved} reserved</p></div></div>
      {room.has_history && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">This room has tenant, invitation, or application records, so it cannot be deleted.</p>}
      <div className="grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-slate-200 p-5"><h3 className="font-bold text-[#0b2545]">About this room</h3><p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-slate-700">{room.description || 'No room description added yet.'}</p></section><section className="rounded-2xl border border-slate-200 p-5"><h3 className="font-bold text-[#0b2545]">Amenities</h3><div className="mt-3 flex flex-wrap gap-2">{amenities.length ? amenities.map((amenity, index) => <span key={`${amenity}-${index}`} className="rounded-full bg-brand-50 px-3 py-1.5 text-sm font-medium text-brand-900">{amenity}</span>) : <p className="text-sm text-slate-600">No amenities listed yet.</p>}</div></section></div>
      <section className="rounded-2xl border border-slate-200 bg-[#f8fbfa] p-5"><div className="flex items-center gap-2"><Users size={20} className="text-brand-700" aria-hidden="true" /><h3 className="font-bold text-[#0b2545]">Assigned tenants</h3><span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-bold text-brand-900">{loading ? '…' : tenants.length}</span></div>
        {loading ? <p role="status" className="mt-4 text-sm text-slate-600">Loading tenants…</p> : error ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"><p role="alert">{error}</p><button type="button" className="mt-2 font-bold underline" onClick={onRetry}>Try again</button></div> : !tenants.length ? <p className="mt-4 rounded-xl bg-white p-4 text-sm text-slate-600">No tenants are assigned to this room yet.</p> : <div className="mt-4 grid gap-3 sm:grid-cols-2">{tenants.map(tenant => <article key={tenant.id} className="rounded-xl border border-brand-100 bg-white p-4"><div className="flex items-center gap-3">{tenant.photo ? <img src={tenant.photo} alt="" className="h-12 w-12 rounded-full object-cover" /> : <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-700 font-bold text-white">{tenant.full_name?.charAt(0).toUpperCase() || '?'}</span>}<div className="min-w-0"><p className="break-words font-bold text-[#0b2545]">{tenant.full_name}</p><p className="text-xs text-brand-800">Current tenant</p></div></div><div className="mt-4 space-y-2 border-t border-slate-100 pt-3 text-sm text-slate-600"><p className="flex items-center gap-2"><CalendarDays size={15} aria-hidden="true" />Moved in {tenant.move_in_date}</p>{tenant.email && <p className="flex items-center gap-2 break-all"><Mail size={15} className="shrink-0" aria-hidden="true" />{tenant.email}</p>}{tenant.phone && <p className="flex items-center gap-2"><Phone size={15} aria-hidden="true" />{tenant.phone}</p>}<p className="font-semibold text-brand-800">Agreed rent: {pesos(tenant.agreed_rent ?? room.monthly_rent)} / month</p></div></article>)}</div>}
      </section>
    </div>
  </dialog>;
}

function DeleteRoomDialog({ room, busy, error, onClose, onConfirm }) {
  const dialogRef = useRef(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return <dialog ref={dialogRef} onClose={onClose} onCancel={event => { if (busy) event.preventDefault(); }} aria-labelledby="delete-room-title" aria-describedby="delete-room-description" className="m-auto w-[min(92vw,460px)] max-w-none rounded-[22px] border border-slate-200 bg-white p-6 text-slate-800 shadow-2xl backdrop:bg-[#0b2545]/75 sm:p-7">
    <span className="grid h-12 w-12 place-items-center rounded-xl bg-red-50 text-red-700"><Trash2 size={23} aria-hidden="true" /></span>
    <h2 id="delete-room-title" className="mt-4 text-xl font-bold text-[#0b2545]">Delete Room {room.room_number}?</h2>
    <p id="delete-room-description" className="mt-2 text-sm leading-6 text-slate-600">This removes the room and its photos. You cannot undo this action.</p>
    {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">{error}</p>}
    <div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" disabled={busy} className={secondaryClass} onClick={() => dialogRef.current?.close()}>Keep room</button><button type="button" disabled={busy} onClick={onConfirm} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 text-sm font-bold text-white transition hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-50"><Trash2 size={16} aria-hidden="true" />{busy ? 'Deleting…' : 'Delete room'}</button></div>
  </dialog>;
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
