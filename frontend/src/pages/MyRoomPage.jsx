import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, DoorOpen, Expand, LogOut, MapPin, Phone, Users, Wallet, X } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/useAuth';
import { PageBanner, SectionCard, EmptySection } from '../components/AppUI';
import { Notice, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import './MyRoomPage.css';

export default function MyRoomPage() {
  const { user } = useAuth();
  const [room, setRoom] = useState(null);
  const [roommates, setRoommates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [movingOut, setMovingOut] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const photoDialogRef = useRef(null);
  const moveOutDialogRef = useRef(null);

  useEffect(() => {
    let active = true;
    api.get('/tenancy').then(({ data }) => {
      if (active) { setRoom(data.assignment); setRoommates(data.roommates || []); }
    }).catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  async function moveOut() {
    setMovingOut(true);
    setError('');
    try {
      const { data } = await api.post('/tenancy/move-out');
      moveOutDialogRef.current?.close();
      setRoom(null);
      setRoommates([]);
      setMessage(data.message);
    } catch (e) {
      setError(errorMessage(e));
      moveOutDialogRef.current?.close();
    } finally {
      setMovingOut(false);
    }
  }

  return (
    <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f6fafc] to-[#f1f4fb] p-4 shadow-sm sm:p-6 lg:p-8">
      <PageBanner eyebrow="My home" title="My room" description="Your assigned room and boarding house details, all in one place." />
      <Notice error={error} message={message} />
      {loading ? <p role="status" className="text-sm text-slate-500">Loading your room…</p> : error && !room ? (
        <button className={secondaryClass} onClick={() => { setError(''); setLoading(true); setAttempt(a => a + 1); }}>Try again</button>
      ) : !room ? (
        <SectionCard title="Your room assignment">
          <EmptySection icon={DoorOpen} title="No room assigned yet" description="Browse available rooms and apply, or accept a direct invitation from your landlord." />
          <div className="mt-5 flex flex-wrap gap-3"><Link to="/available-rooms" className={`${buttonClass} inline-flex min-h-11 items-center`}>Browse rooms</Link><Link to="/profile" className={`${secondaryClass} inline-flex min-h-11 items-center`}>View invitations</Link></div>
        </SectionCard>
      ) : (
        <>
          <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_16px_36px_rgba(16,55,68,0.11)]">
            {room.photo ? <div className="relative h-[clamp(19rem,48vw,36rem)] overflow-hidden bg-brand-50"><img src={room.photo} alt={`Your assigned room ${room.room_number}`} className="my-room-photo absolute inset-0 h-full w-full object-cover object-center" /><button type="button" className="absolute bottom-4 right-4 inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/95 px-4 py-2 text-sm font-semibold text-[#0b2545] shadow-lg transition hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white" onClick={() => photoDialogRef.current?.showModal()}><Expand size={17} aria-hidden="true" />View full photo</button></div> : <div className="flex h-64 items-center justify-center bg-gradient-to-r from-[#0b2545] to-brand-800 text-white"><DoorOpen size={48} aria-hidden="true" /><span className="ml-4 text-sm">Room photo not added yet</span></div>}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 bg-white px-5 py-5 sm:px-6">
              <div className="flex items-center gap-3"><span className="hidden rounded-xl bg-brand-50 p-3 text-brand-700 sm:inline-flex"><DoorOpen size={23} aria-hidden="true" /></span><div><p className="text-xs font-semibold uppercase tracking-[0.1em] text-brand-700">{room.name || 'Your boarding house'}</p><h2 className="mt-1 text-2xl font-bold text-[#0b2545]">Room {room.room_number}</h2></div></div>
              <span className="inline-flex items-center gap-2 rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800"><span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />Assigned to you</span>
            </div>
          </section>
          {room.photo && <dialog ref={photoDialogRef} aria-label={`Full photo of Room ${room.room_number}`} className="m-auto w-[min(94vw,1480px)] max-w-none rounded-2xl border border-slate-200 bg-white p-3 shadow-2xl backdrop:bg-[#0b2545]/85 sm:p-4" onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}><div className="mb-3 flex items-center justify-between gap-4"><p className="font-bold text-[#0b2545]">Room {room.room_number}</p><button type="button" className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-800 hover:bg-brand-100" onClick={() => photoDialogRef.current?.close()}><X size={17} aria-hidden="true" />Close</button></div><img src={room.photo} alt={`Full view of Room ${room.room_number}`} className="h-[min(78vh,880px)] w-full rounded-xl object-contain" /></dialog>}
          <dl className="grid gap-4 sm:grid-cols-3">
            <Detail icon={Wallet} label="Agreed monthly rent" value={pesos(room.agreed_rent)} tone="teal" />
            <Detail icon={CalendarDays} label="Move-in date" value={room.move_in_date} tone="blue" />
            <Detail icon={Users} label="Room capacity" value={`${room.capacity} ${Number(room.capacity) === 1 ? 'person' : 'people'}`} tone="navy" />
          </dl>
          <RoomPanel title="Room occupants" description="People currently assigned to this room.">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <OccupantCard person={{ full_name: user.full_name, photo: user.photo, move_in_date: room.move_in_date }} isYou />
              {roommates.map((person, index) => <OccupantCard key={`${person.full_name}-${person.move_in_date}-${index}`} person={person} />)}
            </div>
            {!roommates.length && <p className="mt-4 text-sm text-slate-600">No roommates right now. Other tenants assigned to this room will appear here.</p>}
          </RoomPanel>
          <div className="grid gap-6 lg:grid-cols-2">
            <RoomPanel title="Boarding house details" description="Contact your landlord if any details need updating.">
              <div className="space-y-4 text-sm text-slate-700">
                <p className="flex gap-3"><Building2 className="shrink-0 text-brand-700" size={20} aria-hidden="true" />{room.name || 'Name not provided'}</p>
                <p className="flex gap-3"><MapPin className="shrink-0 text-brand-700" size={20} aria-hidden="true" />{room.address || 'Address not provided'}</p>
                <p className="flex gap-3"><Phone className="shrink-0 text-brand-700" size={20} aria-hidden="true" />{room.phone || 'Contact number not provided'}</p>
              </div>
            </RoomPanel>
            <RoomPanel title="Boarding House Rules"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">{room.house_rules || 'Your landlord has not added house rules yet.'}</p></RoomPanel>
          </div>
          <section className="flex flex-wrap items-center justify-between gap-4 rounded-[22px] border border-brand-100 bg-white p-5 shadow-sm sm:p-6">
            <div><h2 className="font-bold text-[#0b2545]">Moving out?</h2><p className="mt-1 max-w-2xl text-sm text-slate-600">Record your move-out when you leave. Your room assignment will end today, and the space will become available.</p></div>
            <button type="button" className={`${secondaryClass} inline-flex min-h-11 items-center gap-2`} onClick={() => moveOutDialogRef.current?.showModal()}><LogOut size={18} aria-hidden="true" />Move out</button>
          </section>
          <dialog ref={moveOutDialogRef} aria-labelledby="move-out-title" className="m-auto w-[min(92vw,460px)] max-w-none rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl backdrop:bg-[#0b2545]/70" onCancel={event => { if (movingOut) event.preventDefault(); }}>
            <h2 id="move-out-title" className="text-xl font-bold text-[#0b2545]">Confirm move-out</h2>
            <p className="mt-3 text-sm leading-6 text-slate-700">This will end your assignment to Room {room.room_number} today. You can apply for another room afterward. Your bills and payment records will stay saved.</p>
            <div className="mt-6 flex flex-wrap justify-end gap-3"><button type="button" disabled={movingOut} className={secondaryClass} onClick={() => moveOutDialogRef.current?.close()}>Cancel</button><button type="button" disabled={movingOut} className={`${buttonClass} inline-flex items-center gap-2`} onClick={moveOut}><LogOut size={17} aria-hidden="true" />{movingOut ? 'Recording…' : 'Confirm move-out'}</button></div>
          </dialog>
        </>
      )}
    </div>
  );
}

function Detail({ icon: Icon, label, value, tone }) {
  const colors = {
    teal: { card: 'border-[#12695f] bg-gradient-to-br from-[#0b7669] to-[#105d5c] text-white', icon: 'bg-white/15 text-white', label: 'text-white/85' },
    blue: { card: 'border-[#172b48] bg-gradient-to-br from-[#111e35] to-[#1b304e] text-white', icon: 'bg-white/15 text-white', label: 'text-white/85' },
    navy: { card: 'border-brand-100 bg-gradient-to-br from-[#d9f3ed] to-[#edf9f6] text-[#174a50]', icon: 'bg-brand-700 text-white', label: 'text-[#285c60]' },
  };
  const style = colors[tone];
  return <div className={`min-h-36 rounded-2xl border p-5 shadow-[0_10px_25px_rgba(15,35,55,0.10)] ${style.card}`}><dt className={`flex items-center justify-between gap-3 text-sm font-semibold ${style.label}`}>{label}<span className={`rounded-xl p-2.5 ${style.icon}`}><Icon size={19} aria-hidden="true" /></span></dt><dd className="mt-5 break-words text-2xl font-bold tracking-tight">{value}</dd></div>;
}

function RoomPanel({ title, description, children }) {
  return <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(11,37,69,0.07)]"><div className="h-1 bg-gradient-to-r from-brand-500 to-[#0b2545]" /><div className="border-b border-slate-100 bg-gradient-to-r from-white to-[#f3faf8] px-5 py-5 sm:px-6"><h2 className="text-base font-bold text-[#0b2545] sm:text-lg">{title}</h2>{description && <p className="mt-1 text-sm text-slate-600">{description}</p>}</div><div className="p-5 sm:p-6">{children}</div></section>;
}

function OccupantCard({ person, isYou = false }) {
  return <article className="flex min-w-0 items-center gap-4 rounded-2xl border border-brand-100 bg-[#eaf8f4] p-4">
    {person.photo ? <img src={person.photo} alt={`${person.full_name}'s profile`} className="h-14 w-14 shrink-0 rounded-2xl object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-700 text-lg font-bold text-white" aria-label={`${person.full_name} has no profile photo`}>{person.full_name.trim().charAt(0).toUpperCase()}</span>}
    <div className="min-w-0"><h3 className="break-words font-semibold text-slate-900">{person.full_name}</h3><p className="mt-1 text-xs text-slate-600">{isYou ? 'You' : 'Roommate'} · Since {person.move_in_date}</p></div>
  </article>;
}
