import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from "lucide-react";
import { useAuth } from "../context/useAuth";
import GoogleButton from "../components/GoogleButton";
import boardingHousePhoto from "../assets/boarding-house-login.jpg";
import "./LoginPage.css";

export default function LoginPage() {
  const { user, login, googleSignIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ identifier: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [pendingGoogleCredential, setPendingGoogleCredential] = useState(null);
  const identifierRef = useRef(null);
  const passwordRef = useRef(null);

  useEffect(() => {
    function clearSavedFields() {
      setForm({ identifier: "", password: "" });
      if (identifierRef.current) identifierRef.current.value = "";
      if (passwordRef.current) passwordRef.current.value = "";
    }

    clearSavedFields();
    const frame = window.requestAnimationFrame(clearSavedFields);
    window.addEventListener("pageshow", clearSavedFields);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", clearSavedFields);
    };
  }, []);

  if (user) return <Navigate to="/dashboard" replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const credentials = {
      identifier: identifierRef.current?.value ?? form.identifier,
      password: passwordRef.current?.value ?? form.password,
      remember,
    };

    if (!credentials.identifier.trim() || !credentials.password) {
      setError("Please enter your username or email and password.");
      return;
    }

    setLoading(true);
    try {
      await login(credentials);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle(credential) {
    setError("");
    setPendingGoogleCredential(null);
    setLoading(true);
    try {
      await googleSignIn(credential, undefined, remember);
      navigate("/dashboard");
    } catch (err) {
      if (err.response?.data?.code === "ROLE_REQUIRED") {
        setPendingGoogleCredential(credential);
      } else {
        setError(err.response?.data?.message || err.message);
      }
    } finally {
      setLoading(false);
    }
  }

  async function finishGoogleRegistration(role) {
    if (!pendingGoogleCredential || loading) return;
    setError("");
    setLoading(true);
    try {
      await googleSignIn(pendingGoogleCredential, role, remember);
      setPendingGoogleCredential(null);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page relative isolate flex min-h-screen items-center overflow-hidden bg-[#0b2545] px-3 py-8 sm:px-6 sm:py-10 lg:px-10">
      <div className="login-page__photo absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url(${boardingHousePhoto})` }} aria-hidden="true" />
      <div className="login-page__overlay absolute inset-0 -z-10" aria-hidden="true" />

      <div className="login-page__layout mx-auto grid w-full max-w-7xl items-center gap-8 lg:grid-cols-[0.85fr_1.15fr] lg:gap-12">
        <div className="login-page__intro text-white">
          <div className="login-page__brand flex items-center gap-3">
            <img src="/boardbuddy-logo.svg" alt="" className="h-12 w-12 shrink-0 rounded-2xl bg-white object-contain shadow-[0_8px_24px_rgba(6,35,43,0.22)]" />
            <div>
              <p className="text-lg font-bold leading-tight tracking-tight">BoardBuddy</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-100/90">Boarding house portal</p>
            </div>
          </div>
          <p className="login-page__mobile-intro mt-3 text-sm text-teal-50 lg:hidden">Your boarding house, all in one place.</p>
          <div className="mt-12 hidden lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-teal-200">All in one place</p>
            <h2 className="mt-4 max-w-lg text-4xl font-bold leading-[1.12] tracking-tight xl:text-[2.75rem]">Manage rooms, payments, and updates with ease.</h2>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-100">Everything you need for your BoardingHouse is here.</p>
          </div>
        </div>

        <div className="login-page__card relative w-full max-w-xl justify-self-center overflow-hidden rounded-[28px] border border-white/70 bg-white/95 p-6 shadow-[0_28px_80px_rgba(3,24,44,0.34)] backdrop-blur-sm sm:p-9 lg:justify-self-end lg:p-10">
          <div className="login-page__header mb-8">
            <p className="login-page__eyebrow text-xs font-bold uppercase tracking-[0.16em] text-brand-700"><span className="sm:hidden">BoardBuddy account</span><span className="hidden sm:inline">Welcome back</span></p>
            <h1 className="login-page__title mt-2 text-3xl font-bold tracking-tight text-[#0b2545] sm:text-[2.125rem]"><span className="sm:hidden">Welcome back</span><span className="hidden sm:inline">Login to BoardBuddy</span></h1>
            <p className="login-page__subtitle mt-2 text-sm leading-6 text-slate-600">Enter your account details to continue.</p>
          </div>

          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <form onSubmit={handleSubmit} autoComplete="off" className="login-page__form flex flex-col gap-6">
            <div>
              <label htmlFor="login-identifier" className="mb-2 block text-sm font-semibold text-slate-700">Username or email</label>
              <div className="relative">
                <UserRound size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input ref={identifierRef} id="login-identifier" type="text" name="identifier" autoComplete="off" required value={form.identifier} onChange={handleChange} className="login-page__input min-h-14 w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-11 pr-4 text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100" placeholder="Enter your username or email" />
              </div>
            </div>
            <div>
              <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
              <div className="relative">
                <LockKeyhole size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <input ref={passwordRef} id="login-password" type={showPassword ? "text" : "password"} name="password" autoComplete="off" required value={form.password} onChange={handleChange} className="login-page__input min-h-14 w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3 pl-11 pr-12 text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-4 focus:ring-brand-100" placeholder="Enter your password" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-xl text-slate-500 transition-colors hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-brand-600" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <div className="login-page__options flex flex-wrap items-center justify-between gap-3 text-sm">
              <label className="flex cursor-pointer items-center gap-2.5 font-medium text-slate-700"><input type="checkbox" checked={remember} onChange={event => setRemember(event.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-teal-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700" /><span className="sm:hidden">Remember me</span><span className="hidden sm:inline">Remember me on this device</span></label>
              <Link to="/forgot-password" className="font-semibold text-brand-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700">Forgot password?</Link>
            </div>
            <button type="submit" disabled={loading} aria-busy={loading} className="login-page__submit group flex min-h-14 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 font-semibold text-white shadow-[0_10px_20px_rgba(15,118,110,0.2)] hover:shadow-[0_14px_28px_rgba(15,118,110,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-70">
              {loading ? <><span className="login-page__spinner" aria-hidden="true" />Signing in...</> : <>Login<ArrowRight size={18} className="transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:transform-none" aria-hidden="true" /></>}
            </button>
          </form>

          <div className="login-page__alternatives mt-7">
            <div className="login-page__divider mb-4 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-500"><span className="h-px flex-1 bg-slate-200" /><span>Or continue with</span><span className="h-px flex-1 bg-slate-200" /></div>
            <div className="login-page__google-panel rounded-2xl border border-teal-100 bg-teal-50/70 px-4 py-4 sm:px-5">
              <div className="login-page__google-button login-page__google-button--login mx-auto w-full max-w-[400px]">
                <GoogleButton onCredential={handleGoogle} showDivider={false} showUnavailable maxWidth={400} />
              </div>
            </div>
            {pendingGoogleCredential && (
              <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50 p-4" aria-label="Choose your account type">
                <p className="font-semibold text-[#0b2545]">Choose your account type</p>
                <p className="mt-1 text-sm text-slate-600">Your Google account is new to BoardBuddy. Choose how you will use it.</p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  <button type="button" disabled={loading} onClick={() => finishGoogleRegistration("tenant")} className="min-h-11 rounded-xl bg-brand-700 px-4 font-semibold text-white transition hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:opacity-60">I am a tenant</button>
                  <button type="button" disabled={loading} onClick={() => finishGoogleRegistration("landlord")} className="min-h-11 rounded-xl bg-[#0b2545] px-4 font-semibold text-white transition hover:bg-[#143b66] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0b2545] disabled:opacity-60">I am a landlord</button>
                </div>
                <button type="button" disabled={loading} onClick={() => setPendingGoogleCredential(null)} className="mt-3 text-sm font-medium text-slate-600 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-brand-700 disabled:opacity-60">Cancel</button>
              </div>
            )}
          </div>

          <div className="login-page__register mt-6 border-t border-slate-200 pt-6 text-center">
            <p className="login-page__register-prompt mb-3 text-sm text-slate-600">New to BoardBuddy?</p>
            <Link to="/register" className="login-page__submit login-page__register-link flex min-h-14 w-full items-center justify-center rounded-xl bg-gradient-to-r from-brand-700 to-brand-600 px-4 text-sm font-semibold text-white shadow-[0_10px_20px_rgba(15,118,110,0.2)] hover:shadow-[0_14px_28px_rgba(15,118,110,0.28)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">Create an account</Link>
            <p className="login-page__register-note mt-3 text-xs text-slate-500">Choose Landlord or Tenant when you register.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
