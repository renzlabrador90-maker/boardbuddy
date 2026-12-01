import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, DoorOpen, MapPin, Phone, Users, Wallet } from 'lucide-react';
import api from '../services/api';
import { PageHeader, SectionCard, EmptySection } from '../components/AppUI';
import { Notice, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';

export default function MyRoomPage() {
  const [room, setRoom] = useState(null);
  const [roommates, setRoommates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    api.get('/tenancy').then(({ data }) => {
      if (active) { setRoom(data.assignment); setRoommates(data.roommates || []); }
    }).catch(e => { if (active) setError(errorMessage(e)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  return (
    <div className="space-y-6 rounded-[28px] border border-white bg-gradient-to-br from-[#effaf9] via-[#f6fafc] to-[#eef3fb] p-4 shadow-sm sm:p-6 lg:p-8">
      <PageHeader eyebrow="My home" title="My room" description="Your assigned room and boarding house details, all in one place." />
      <Notice error={error} />
      {loading ? <p role="status" className="text-sm text-slate-500">Loading your room…</p> : error ? (
        <button className={secondaryClass} onClick={() => { setError(''); setLoading(true); setAttempt(a => a + 1); }}>Try again</button>
      ) : !room ? (
        <SectionCard title="Your room assignment">
          <EmptySection icon={DoorOpen} title="No room assigned yet" description="Join your boarding house or accept your landlord’s room invitation from your Profile page." />
          <Link to="/profile" className={`${buttonClass} mt-5 inline-flex`}>View requests and invitations</Link>
        </SectionCard>
      ) : (
        <>
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_12px_30px_rgba(16,55,68,0.08)]">
            {room.photo ? <img src={room.photo} alt={`Your assigned room ${room.room_number}`} className="max-h-96 w-full object-cover" /> : <div className="flex h-40 items-center justify-center bg-gradient-to-r from-[#0b2545] to-brand-800 text-white"><DoorOpen size={48} aria-hidden="true" /><span className="ml-4 text-sm">Room photo not added yet</span></div>}
            <div className="flex flex-wrap items-center justify-between gap-4 p-6">
              <div><p className="text-sm font-medium text-brand-700">{room.name || 'Your boarding house'}</p><h2 className="mt-1 text-2xl font-bold text-slate-900">Room {room.room_number}</h2></div>
              <span className="rounded-full bg-emerald-50 px-4 py-2 text-sm font-semibold text-emerald-800">Assigned to you</span>
            </div>
          </section>
          <dl className="grid gap-4 sm:grid-cols-3">
            <Detail icon={Wallet} label="Agreed monthly rent" value={pesos(room.agreed_rent)} tone="teal" />
            <Detail icon={CalendarDays} label="Move-in date" value={room.move_in_date} tone="blue" />
            <Detail icon={Users} label="Room capacity" value={`${room.capacity} ${Number(room.capacity) === 1 ? 'person' : 'people'}`} tone="navy" />
          </dl>
          <SectionCard title="My roommates" description="People currently assigned to the same room as you.">
            {!roommates.length ? <EmptySection icon={Users} title="No roommates right now" description="Other tenants assigned to your room will appear here." /> : <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{roommates.map((person, index) => <article key={`${person.full_name}-${person.move_in_date}-${index}`} className="flex min-w-0 items-center gap-4 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-4 shadow-sm">
              {person.photo ? <img src={person.photo} alt={`${person.full_name}'s profile`} className="h-14 w-14 shrink-0 rounded-2xl object-cover" /> : <span className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-brand-700 text-lg font-bold text-white" aria-label={`${person.full_name} has no profile photo`}>{person.full_name.trim().charAt(0).toUpperCase()}</span>}
              <div className="min-w-0"><h3 className="break-words font-semibold text-slate-900">{person.full_name}</h3><p className="mt-1 text-xs text-slate-600">Roommate · Since {person.move_in_date}</p></div>
            </article>)}</div>}
          </SectionCard>
          <div className="grid gap-6 lg:grid-cols-2">
            <SectionCard title="Boarding house details" description="Contact your landlord if any details need updating.">
              <div className="space-y-4 text-sm text-slate-700">
                <p className="flex gap-3"><Building2 className="shrink-0 text-brand-700" size={20} aria-hidden="true" />{room.name || 'Name not provided'}</p>
                <p className="flex gap-3"><MapPin className="shrink-0 text-brand-700" size={20} aria-hidden="true" />{room.address || 'Address not provided'}</p>
                <p className="flex gap-3"><Phone className="shrink-0 text-brand-700" size={20} aria-hidden="true" />{room.phone || 'Contact number not provided'}</p>
              </div>
            </SectionCard>
            <SectionCard title="Boarding House Rules"><p className="whitespace-pre-wrap break-words text-sm leading-7 text-slate-600">{room.house_rules || 'Your landlord has not added house rules yet.'}</p></SectionCard>
          </div>
        </>
      )}
    </div>
  );
}

function Detail({ icon: Icon, label, value, tone }) {
  const colors = { teal: 'border-brand-100 bg-gradient-to-br from-[#e8f8f4] to-white', blue: 'border-sky-100 bg-gradient-to-br from-[#ecf6fc] to-white', navy: 'border-slate-200 bg-gradient-to-br from-[#eef2f8] to-white' };
  return <div className={`rounded-2xl border p-5 shadow-sm ${colors[tone]}`}><dt className="flex items-center gap-2 text-sm font-medium text-slate-600"><span className="rounded-lg bg-white/80 p-2 text-brand-700"><Icon size={18} aria-hidden="true" /></span>{label}</dt><dd className="mt-3 break-words text-xl font-bold text-slate-900">{value}</dd></div>;
}
