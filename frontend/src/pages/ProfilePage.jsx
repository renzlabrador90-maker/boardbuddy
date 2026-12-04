import TenantConnections from '../components/TenantConnections';
import ProfileBanner from '../components/ProfileBanner';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Building2, CalendarDays, DoorOpen, Eye, EyeOff, KeyRound, MapPin, Phone, Wallet } from 'lucide-react';
import { useAuth } from '../context/useAuth';
import api from '../services/api';
import { SectionCard, EmptySection } from '../components/AppUI';
import { Field, PhotoInput, Notice, buttonClass, secondaryClass } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
const profileInputClass = 'mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100';
export default function ProfilePage(){
  const {user,refreshUser}=useAuth();
  const [form,setForm]=useState(null),[tenancy,setTenancy]=useState({assignment:null,invitations:[]}),[loading,setLoading]=useState(true),[busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState('');
  useEffect(()=>{Promise.all([api.get('/profile'),user.role==='tenant'?api.get('/tenancy'):Promise.resolve(null)]).then(([profile,room])=>{setForm({...profile.data,phone:profile.data.phone||''});if(room)setTenancy(room.data);}).catch(e=>setError(errorMessage(e))).finally(()=>setLoading(false));},[user.role]);
  async function save(e){e.preventDefault();setBusy(true);setError('');setMessage('');try{await api.put('/profile',form);await refreshUser();setMessage('Profile updated. Your saved details are shown above.');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
  async function respond(id,action){setBusy(true);setError('');setMessage('');try{await api.post('/invitations/'+id+'/respond',{action});setTenancy((await api.get('/tenancy')).data);setMessage('Room invitation '+action+'.');}catch(e){setError(errorMessage(e));}finally{setBusy(false);}}
  const assignment=tenancy.assignment;
  if(user.role==='tenant') return <TenantProfile user={user} form={form} setForm={setForm} tenancy={tenancy} assignment={assignment} loading={loading} busy={busy} error={error} message={message} setError={setError} onSave={save} onRespond={respond} />;
  return <LandlordProfile user={user} form={form} setForm={setForm} loading={loading} busy={busy} error={error} message={message} setError={setError} onSave={save} />;
}

function LandlordProfile({ user, form, setForm, loading, busy, error, message, setError, onSave }) {
  return <div className="rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f7fafc] to-[#eef3fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <ProfileBanner user={user} />
    <Notice error={error} message={message} />
    {loading ? <p role="status" className="text-sm text-slate-600">Loading profile…</p> : form && <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <div className="space-y-6"><SectionCard title="Account information" description="Edit your name, contact number, and profile photo."><form onSubmit={onSave}><fieldset disabled={busy} className="space-y-5">
        <PhotoInput label="Profile photo" hint="JPEG or PNG, up to 10 MB. Large photos are resized automatically. Save your profile to apply the change." value={form.photo} onChange={photo => setForm(current => ({ ...current, photo }))} onError={setError} disabled={busy} profileStyle fallbackInitial={user.full_name.charAt(0).toUpperCase()} />
        <Field label="Full name" className={profileInputClass} required maxLength={150} value={form.full_name} onChange={event => setForm(current => ({ ...current, full_name: event.target.value }))} />
        <Field label="Contact number" className={profileInputClass} maxLength={30} value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))} />
        <div className="border-t border-slate-100 pt-5"><button className={`${buttonClass} min-h-11 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>{busy ? 'Saving…' : 'Save profile'}</button></div>
      </fieldset></form></SectionCard><RecoveryCodeSection /></div>
      <SectionCard title="Your boarding house" description="Manage your property details, photo, and house rules.">
        <div className="rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5">
          <span className="inline-flex rounded-xl bg-white p-3 text-brand-700 shadow-sm"><Building2 size={22} aria-hidden="true" /></span>
          <h3 className="mt-4 text-lg font-bold text-[#0b2545]">Boarding house rules</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">Keep your boarding house information and rules up to date for your tenants.</p>
          <Link className={`${buttonClass} mt-5 inline-flex min-h-11 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`} to="/property">View boarding house rules</Link>
        </div>
      </SectionCard>
    </div>}
  </div>;
}

function TenantProfile({ user, form, setForm, tenancy, assignment, loading, busy, error, message, setError, onSave, onRespond }) {
  return <div className="rounded-[28px] border border-white bg-gradient-to-br from-[#f0faf8] via-[#f7fafc] to-[#eef3fb] p-4 shadow-sm sm:p-6 lg:p-8">
    <ProfileBanner user={user} />
    <Notice error={error} message={message} />
    {loading ? <p role="status" className="text-sm text-slate-600">Loading profile…</p> : form && <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <div className="space-y-6"><SectionCard title="Account information" description="Edit your name, contact number, and profile photo."><form onSubmit={onSave}><fieldset disabled={busy} className="space-y-5">
        <PhotoInput label="Profile photo" hint="JPEG or PNG, up to 10 MB. Large photos are resized automatically. Save your profile to apply the change." value={form.photo} onChange={photo => setForm(current => ({ ...current, photo }))} onError={setError} disabled={busy} profileStyle fallbackInitial={user.full_name.charAt(0).toUpperCase()} />
        {user.username && <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3"><p className="text-xs font-semibold uppercase tracking-wide text-brand-800">Your username</p><p className="mt-1 font-semibold text-[#0b2545]">@{user.username}</p><p className="mt-1 text-xs text-slate-600">Share this with your landlord so they can invite you without an email address.</p></div>}
        <Field label="Full name" className={profileInputClass} required maxLength={150} value={form.full_name} onChange={event => setForm(current => ({ ...current, full_name: event.target.value }))} />
        <Field label="Contact number" className={profileInputClass} maxLength={30} value={form.phone} onChange={event => setForm(current => ({ ...current, phone: event.target.value }))} />
        <div className="border-t border-slate-100 pt-5"><button className={`${buttonClass} min-h-11 px-6 shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700`}>{busy ? 'Saving…' : 'Save profile'}</button></div>
      </fieldset></form></SectionCard><RecoveryCodeSection /></div>
      <div className="space-y-6">
        <SectionCard title="Room & tenancy" description="Your current boarding house details.">{assignment ? <div className="space-y-4 text-sm"><Detail icon={Building2} label="Boarding house" value={assignment.name} /><Detail icon={DoorOpen} label="Room" value={`Room ${assignment.room_number}`} /><Detail icon={MapPin} label="Address" value={assignment.address} /><Detail icon={Phone} label="Contact" value={assignment.phone || 'Not provided'} /><Detail icon={CalendarDays} label="Move-in date" value={assignment.move_in_date} /><Detail icon={Wallet} label="Monthly rent" value={pesos(assignment.agreed_rent)} /><div className="border-t border-slate-100 pt-4"><h3 className="font-semibold text-[#0b2545]">House rules</h3><p className="mt-2 whitespace-pre-wrap break-words leading-6 text-slate-600">{assignment.house_rules || 'No house rules added yet.'}</p></div></div> : <EmptySection icon={DoorOpen} title="No room assigned yet" description="Ask your landlord to invite your username or email, then accept the invitation below." />}</SectionCard>
        <SectionCard title="Room invitations" description="Review room offers sent to your account.">{!tenancy.invitations.length ? <EmptySection icon={DoorOpen} title="No pending invitations" description="Room offers from your landlord will appear here." /> : <div className="space-y-4">{tenancy.invitations.map(invitation => <article key={invitation.id} className="rounded-2xl border border-brand-100 bg-brand-50/60 p-4"><h3 className="font-bold text-[#0b2545]">{invitation.name} · Room {invitation.room_number}</h3><p className="mt-2 text-sm text-slate-600">Move-in {invitation.move_in_date} · {pesos(invitation.agreed_rent)} / month</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" disabled={busy || !!assignment} className={buttonClass} onClick={() => onRespond(invitation.id, 'accepted')}>Accept</button><button type="button" disabled={busy} className={`${secondaryClass} bg-white`} onClick={() => onRespond(invitation.id, 'declined')}>Decline</button></div>{assignment && <p className="mt-3 text-xs text-slate-600">You already have an active room. Contact your landlord before accepting another.</p>}</article>)}</div>}</SectionCard>
        <TenantConnections />
      </div>
    </div>}
  </div>;
}

function RecoveryCodeSection() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  async function generate(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    setRecoveryCode('');
    try {
      const { data } = await api.post('/auth/recovery-code', { currentPassword });
      setRecoveryCode(data.recoveryCode);
      setCurrentPassword('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }
  return <SectionCard title="Password recovery" description="Keep a backup way to access your account.">
    <div className="rounded-2xl border border-[#ccebe3] bg-gradient-to-br from-[#e9f8f3] to-[#f6fbfa] p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-700 text-white shadow-sm"><KeyRound size={21} aria-hidden="true" /></span>
        <div><p className="font-bold text-[#0b2545]">Your backup code</p><p className="mt-1 text-sm leading-5 text-slate-600">Create a code to use if you forget your password. Save it somewhere private.</p></div>
      </div>
      <form onSubmit={generate} className="mt-5">
        <label htmlFor="recovery-current-password" className="text-sm font-semibold text-[#0b2545]">Current password</label>
        <div className="relative"><input id="recovery-current-password" type={showPassword ? 'text' : 'password'} autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} className={`${profileInputClass} pr-12`} /><button type="button" onClick={() => setShowPassword(visible => !visible)} aria-label={showPassword ? 'Hide current password' : 'Show current password'} aria-pressed={showPassword} className="absolute inset-y-0 right-0 mt-2 flex w-12 items-center justify-center rounded-r-xl text-slate-500 transition hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-700">{showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button></div>
        <p className="mt-2 text-xs leading-5 text-slate-600">If you sign in only with Google, leave this blank.</p>
        <button type="submit" disabled={busy} className={`${buttonClass} mt-5 min-h-12 w-full gap-2 px-5 disabled:opacity-60 sm:w-auto`}><KeyRound size={17} aria-hidden="true" />{busy ? 'Creating…' : 'Create recovery code'}</button>
      </form>
    </div>
    {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {recoveryCode && <div role="status" className="mt-4 rounded-2xl border border-teal-200 bg-teal-50 p-4 sm:p-5"><p className="font-semibold text-[#0b2545]">Save this code now</p><p className="mt-1 text-sm text-slate-600">Your old code no longer works. This one is shown only once.</p><code className="mt-3 block select-all break-all rounded-xl border border-teal-200 bg-white p-3 text-center text-sm font-bold tracking-wide text-[#0b2545]">{recoveryCode}</code></div>}
  </SectionCard>;
}

function Detail({ icon: Icon, label, value }) {
  return <div className="flex items-start gap-3 rounded-xl border border-brand-100 bg-gradient-to-r from-[#f2faf7] to-white p-3.5"><span className="rounded-xl bg-white p-2 text-brand-700 shadow-sm"><Icon size={18} aria-hidden="true" /></span><div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</p><p className="mt-1 break-words font-semibold text-[#0b2545]">{value || 'Not provided'}</p></div></div>;
}
