import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';
import api from '../services/api';
import { errorMessage } from '../services/records';
import boardingHousePhoto from '../assets/boarding-house-login.jpg';
import './LoginPage.css';

const inputClass = 'login-page__input min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-slate-900 outline-none transition focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-100';
const actionClass = 'login-page__submit flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 font-semibold text-white shadow-[0_10px_20px_rgba(15,118,110,0.2)] hover:shadow-[0_14px_28px_rgba(15,118,110,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-60';

function RecoveryShell({ title, description, children }) {
  return <main className="login-page relative isolate flex min-h-screen items-center overflow-hidden bg-[#0b2545] px-3 py-8 sm:px-6">
    <div className="login-page__photo absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url(${boardingHousePhoto})` }} aria-hidden="true" />
    <div className="login-page__overlay absolute inset-0 -z-10" aria-hidden="true" />
    <div className="login-page__card mx-auto w-full max-w-lg rounded-[28px] border border-white/70 bg-white/95 p-6 shadow-[0_28px_80px_rgba(3,24,44,0.34)] sm:p-9">
      <img src="/boardbuddy-logo.svg" alt="BoardBuddy" className="h-12 w-12 rounded-xl bg-white object-contain" />
      <p className="mt-7 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Account help</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0b2545]">{title}</h1>
      <p className="mt-2 text-sm leading-6 text-slate-600">{description}</p>
      <div className="mt-7">{children}</div>
      <Link to="/login" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-brand-700 hover:underline"><ArrowLeft size={16} aria-hidden="true" />Back to login</Link>
    </div>
  </main>;
}

function PasswordField({ id, label, value, onChange }) {
  const [visible, setVisible] = useState(false);
  return <div><label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-700">{label}</label><div className="relative"><input id={id} type={visible ? 'text' : 'password'} autoComplete="new-password" required minLength={8} value={value} onChange={onChange} className={`${inputClass} pr-12`} /><button type="button" onClick={() => setVisible(current => !current)} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} aria-pressed={visible} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-500 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600">{visible ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button></div></div>;
}

export function ForgotPasswordPage() {
  const [method, setMethod] = useState('email');
  const [emailAvailable, setEmailAvailable] = useState(null);
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    api.get('/auth/recovery-config').then(({ data }) => {
      setEmailAvailable(Boolean(data.emailAvailable));
      if (!data.emailAvailable) setMethod('code');
    }).catch(() => { setEmailAvailable(false); setMethod('code'); });
  }, []);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setMessage('');
    if (method === 'code' && password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      if (method === 'email') {
        const { data } = await api.post('/auth/forgot-password', { identifier });
        setMessage(data.message);
      } else {
        await api.post('/auth/reset-with-code', { identifier, recoveryCode: code, password });
        setDone(true);
        setPassword('');
        setConfirm('');
        setCode('');
      }
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <RecoveryShell title="Forgot password?" description="Choose how you want to reset your BoardBuddy password.">
    {done ? <div role="status" className="rounded-2xl border border-teal-200 bg-teal-50 p-5 text-center"><CheckCircle2 size={38} className="mx-auto text-brand-700" aria-hidden="true" /><p className="mt-3 font-semibold text-[#0b2545]">Your password was updated.</p><p className="mt-1 text-sm text-slate-600">Log in with your new password. Your recovery code has been used.</p><Link to="/login" className={`${actionClass} mt-5`}>Go to login<ArrowRight size={17} aria-hidden="true" /></Link></div> : <>
      <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1" aria-label="Password reset method">
        <button type="button" aria-pressed={method === 'email'} disabled={emailAvailable === false} onClick={() => { setMethod('email'); setError(''); setMessage(''); }} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50 ${method === 'email' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}`}><Mail size={17} aria-hidden="true" />Email link</button>
        <button type="button" aria-pressed={method === 'code'} onClick={() => { setMethod('code'); setError(''); setMessage(''); }} className={`flex min-h-11 items-center justify-center gap-2 rounded-lg text-sm font-semibold ${method === 'code' ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-600'}`}><KeyRound size={17} aria-hidden="true" />Recovery code</button>
      </div>
      {emailAvailable === false && <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">Email reset is not set up yet. Use your recovery code.</p>}
      <p className="mt-4 text-sm leading-6 text-slate-600">{method === 'email' ? 'Use this if your account has an email address. We will send a link that lasts 30 minutes.' : 'Use the code you saved when you created your account or from your profile.'}</p>
      {error && <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {message && <p role="status" className="mt-4 rounded-xl border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">{message}</p>}
      <form onSubmit={submit} className="mt-5 space-y-4">
        <div><label htmlFor="recovery-identifier" className="mb-2 block text-sm font-semibold text-slate-700">Username or email</label><input id="recovery-identifier" autoComplete="username" required maxLength={255} value={identifier} onChange={event => setIdentifier(event.target.value)} className={inputClass} /></div>
        {method === 'code' && <><div><label htmlFor="recovery-code" className="mb-2 block text-sm font-semibold text-slate-700">Recovery code</label><input id="recovery-code" autoComplete="off" required value={code} onChange={event => setCode(event.target.value)} className={inputClass} placeholder="Your saved code" /></div><PasswordField id="recovery-new-password" label="New password" value={password} onChange={event => setPassword(event.target.value)} /><PasswordField id="recovery-confirm-password" label="Confirm new password" value={confirm} onChange={event => setConfirm(event.target.value)} /></>}
        <button type="submit" disabled={busy} className={actionClass}>{busy ? 'Please wait…' : method === 'email' ? 'Send reset link' : 'Reset password'}<ArrowRight size={17} aria-hidden="true" /></button>
      </form>
    </>}
  </RecoveryShell>;
}

export function ResetPasswordPage() {
  const [token] = useState(() => new URLSearchParams(window.location.search).get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => { if (token) window.history.replaceState({}, '', '/reset-password'); }, [token]);

  async function submit(event) {
    event.preventDefault();
    setError('');
    if (password !== confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setPassword('');
      setConfirm('');
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return <RecoveryShell title="Set a new password" description="Choose a new password for your BoardBuddy account.">
    {done ? <div role="status" className="rounded-2xl border border-teal-200 bg-teal-50 p-5 text-center"><CheckCircle2 size={38} className="mx-auto text-brand-700" aria-hidden="true" /><p className="mt-3 font-semibold text-[#0b2545]">Your password was updated.</p><Link to="/login" className={`${actionClass} mt-5`}>Go to login<ArrowRight size={17} aria-hidden="true" /></Link></div> : !token ? <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">This reset link is missing or invalid. Request a new link from the Forgot password page.</p> : <form onSubmit={submit} className="space-y-4">{error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}<PasswordField id="reset-new-password" label="New password" value={password} onChange={event => setPassword(event.target.value)} /><PasswordField id="reset-confirm-password" label="Confirm new password" value={confirm} onChange={event => setConfirm(event.target.value)} /><button type="submit" disabled={busy} className={actionClass}>{busy ? 'Saving…' : 'Save new password'}<ArrowRight size={17} aria-hidden="true" /></button></form>}
    <Link to="/forgot-password" className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline">Request another reset</Link>
  </RecoveryShell>;
}
