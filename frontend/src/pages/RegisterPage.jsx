import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { useAuth } from "../context/useAuth";
import GoogleButton from "../components/GoogleButton";
import boardingHousePhoto from "../assets/boarding-house-login.jpg";
import "./LoginPage.css";

export default function RegisterPage() {
  const { user, register, googleSignIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    full_name: "", username: "", password: "", confirm: "", role: "tenant",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [createdUsername, setCreatedUsername] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");

  if (user) return <Navigate to="/dashboard" replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function validate() {
    if (!form.full_name.trim()) return "Full name is required.";
    if (!form.username.trim()) return "Username is required.";
    if (!/^[a-z0-9_]{3,30}$/.test(form.username.trim().toLowerCase())) return "Username must be 3 to 30 letters, numbers, or underscores.";
    if (form.password.length < 8) return "Password must be at least 8 characters.";
    if (form.password !== form.confirm) return "Passwords do not match.";
    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);

    setError("");
    setLoading(true);
    try {
      const result = await register({
        full_name: form.full_name.trim(),
        username: form.username.trim().toLowerCase(),
        password: form.password,
        role: form.role,
      });
      setCreatedUsername(form.username.trim().toLowerCase());
      setRecoveryCode(result.recoveryCode);
      setForm({ full_name: "", username: "", password: "", confirm: "", role: "tenant" });
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(credential) {
    setError("");
    setLoading(true);
    try {
      await googleSignIn(credential, form.role);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  const input = "login-page__input min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-slate-900 outline-none transition focus:border-brand-600 focus:bg-white focus:ring-4 focus:ring-brand-100";

  return (
    <main className="login-page relative isolate flex min-h-screen items-center overflow-hidden bg-[#0b2545] px-3 py-8 sm:px-6 sm:py-10 lg:px-10">
      <div className="login-page__photo absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url(${boardingHousePhoto})` }} aria-hidden="true" />
      <div className="login-page__overlay absolute inset-0 -z-10" aria-hidden="true" />
      <div className="mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
        <div className="login-page__intro text-white">
          <div className="flex items-center gap-3"><img src="/boardbuddy-logo.svg" alt="" className="h-12 w-12 shrink-0 rounded-2xl bg-white object-contain shadow-[0_8px_24px_rgba(6,35,43,0.22)]" /><div><p className="text-lg font-bold leading-tight tracking-tight">BoardBuddy</p><p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100/90">Boarding house portal</p></div></div>
          <div className="mt-12 hidden lg:block"><p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-200">Start here</p><h2 className="mt-4 max-w-lg text-4xl font-bold leading-[1.12] tracking-tight xl:text-[2.75rem]">Your room or property, all in one place.</h2><p className="mt-5 max-w-md text-base leading-7 text-slate-100">Create your account to get started with BoardBuddy.</p></div>
        </div>
        <div className="login-page__card w-full max-w-xl justify-self-center rounded-[28px] border border-white/70 bg-white/95 p-6 shadow-[0_28px_80px_rgba(3,24,44,0.34)] backdrop-blur-sm sm:p-9 lg:justify-self-end lg:p-10">
          <div className="mb-6"><p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Join BoardBuddy</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-[#0b2545] sm:text-[2.125rem]">{createdUsername ? "Account created" : "Create your account"}</h1><p className="mt-2 text-sm leading-6 text-slate-600">{createdUsername ? "Your BoardBuddy account is ready." : "Choose your role and add your account details."}</p></div>
          {createdUsername ? (
            <div role="status" className="rounded-2xl border border-teal-200 bg-teal-50 p-6 text-center sm:p-8">
              <CheckCircle2 size={44} className="mx-auto text-brand-700" aria-hidden="true" />
              <p className="mt-4 text-lg font-bold text-[#0b2545]">Your account was created successfully.</p>
              <p className="mt-2 text-sm leading-6 text-slate-700">Log in with <strong>@{createdUsername}</strong> and the password you just created.</p>
              <div className="mt-5 rounded-xl border border-teal-200 bg-white p-4 text-left"><p className="text-sm font-semibold text-[#0b2545]">Save your recovery code</p><p className="mt-1 text-xs leading-5 text-slate-600">You can use this code if you forget your password. It is shown only now. Keep it somewhere private.</p><code className="mt-3 block break-all rounded-lg bg-slate-100 p-3 text-center text-sm font-bold tracking-wide text-[#0b2545]">{recoveryCode}</code></div>
              <Link to="/login" className="login-page__submit mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 font-semibold text-white shadow-[0_10px_20px_rgba(15,118,110,0.2)] hover:shadow-[0_14px_28px_rgba(15,118,110,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">Go to login<ArrowRight size={18} aria-hidden="true" /></Link>
            </div>
          ) : <>
          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div><label htmlFor="register-name" className="mb-2 block text-sm font-semibold text-slate-700">Full name</label><div className="relative"><UserRound size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input id="register-name" name="full_name" autoComplete="name" required value={form.full_name} onChange={handleChange} className={`${input} pl-11`} /></div></div>
            <div><label htmlFor="register-username" className="mb-2 block text-sm font-semibold text-slate-700">Username</label><input id="register-username" name="username" autoComplete="username" minLength={3} maxLength={30} required value={form.username} onChange={handleChange} className={input} /><p className="mt-1 text-xs text-slate-500">Use 3–30 letters, numbers, or underscores to log in.</p></div>
            <div><label htmlFor="register-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label><div className="relative"><LockKeyhole size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input id="register-password" type={showPassword ? "text" : "password"} name="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={handleChange} className={`${input} pl-11 pr-12`} /><button type="button" onClick={() => setShowPassword(visible => !visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>{showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button></div></div>
            <div><label htmlFor="register-role" className="mb-2 block text-sm font-semibold text-slate-700">I am a</label><select id="register-role" name="role" value={form.role} onChange={handleChange} className={input}><option value="tenant">Tenant</option><option value="landlord">Landlord</option></select></div>
            <div><label htmlFor="register-confirm" className="mb-2 block text-sm font-semibold text-slate-700">Confirm password</label><div className="relative"><input id="register-confirm" type={showConfirm ? "text" : "password"} name="confirm" autoComplete="new-password" required value={form.confirm} onChange={handleChange} className={`${input} pr-12`} /><button type="button" onClick={() => setShowConfirm(visible => !visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600" aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"} aria-pressed={showConfirm}>{showConfirm ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}</button></div></div>
            <button type="submit" disabled={loading} aria-busy={loading} className="login-page__submit group flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 font-semibold text-white shadow-[0_10px_20px_rgba(15,118,110,0.2)] hover:shadow-[0_14px_28px_rgba(15,118,110,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-70">{loading ? <><span className="login-page__spinner" aria-hidden="true" />Creating account…</> : <>Create account<ArrowRight size={18} aria-hidden="true" /></>}</button>
          </form>
          <div className="mt-6 border-t border-slate-200 pt-5"><p className="mb-3 text-center text-sm font-semibold text-[#0b2545]">Or continue with Google</p><div className="login-page__google-button"><GoogleButton onCredential={handleGoogle} showDivider={false} showUnavailable /></div></div>
          <p className="mt-6 text-center text-sm text-slate-600">Already have an account? <Link to="/login" className="font-semibold text-brand-700 underline-offset-2 hover:underline">Login</Link></p>
          </>}
        </div>
      </div>
    </main>
  );
}
