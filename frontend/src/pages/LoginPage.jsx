import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Building2, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/useAuth";
import GoogleButton from "../components/GoogleButton";
import boardingHousePhoto from "../assets/boarding-house-login.jpg";

export default function LoginPage() {
  const { user, login, googleSignIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  if (user) return <Navigate to="/dashboard" replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      await login(form);
      navigate("/dashboard");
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
      await googleSignIn(credential);
      navigate("/dashboard");
    } catch (err) {
      setError(err.response?.data?.message || err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="relative isolate flex min-h-screen items-center overflow-hidden bg-[#0b2545] px-4 py-8 sm:px-6 lg:px-10">
      <div className="absolute inset-0 -z-20 bg-cover bg-center" style={{ backgroundImage: `url(${boardingHousePhoto})` }} aria-hidden="true" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b2545]/85 via-[#0b2545]/55 to-[#0b2545]/60" aria-hidden="true" />

      <div className="mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[1fr_0.9fr] lg:gap-16">
        <div className="text-white">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-brand-500 p-2.5"><Building2 size={24} aria-hidden="true" /></span>
            <div>
              <p className="text-lg font-bold leading-tight">BoardBuddy</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-200">Boarding house portal</p>
            </div>
          </div>
          <div className="mt-10 hidden lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-300">● All in one place</p>
            <h2 className="mt-4 max-w-md text-4xl font-bold leading-tight tracking-tight">Manage rooms, payments, and updates with ease.</h2>
            <p className="mt-5 max-w-md text-base leading-7 text-slate-100">Everything you need for your BoardBuddy account is here.</p>
          </div>
        </div>

        <div className="w-full max-w-md justify-self-center rounded-2xl bg-white p-6 shadow-2xl sm:p-8 lg:justify-self-end">
          <div className="mb-7">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Welcome back</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Login to BoardBuddy</h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">Enter your account details to continue.</p>
          </div>

          {error && <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="login-email" className="mb-2 block text-sm font-semibold text-slate-700">Email address</label>
              <input id="login-email" type="email" name="email" autoComplete="email" required value={form.email} onChange={handleChange} className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100" placeholder="you@example.com" />
            </div>
            <div>
              <label htmlFor="login-password" className="mb-2 block text-sm font-semibold text-slate-700">Password</label>
              <div className="relative">
                <input id="login-password" type={showPassword ? "text" : "password"} name="password" autoComplete="current-password" required value={form.password} onChange={handleChange} className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-4 pr-12 text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100" placeholder="Enter your password" />
                <button type="button" onClick={() => setShowPassword((visible) => !visible)} className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-lg text-slate-500 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-brand-600" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword}>
                  {showPassword ? <EyeOff size={19} aria-hidden="true" /> : <Eye size={19} aria-hidden="true" />}
                </button>
              </div>
            </div>
            <button type="submit" disabled={loading} className="min-h-12 w-full rounded-lg bg-brand-500 px-4 font-semibold text-white transition hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60">
              {loading ? "Signing in..." : "Login"}
            </button>
          </form>

          <GoogleButton onCredential={handleGoogle} />

          <div className="mt-7 border-t border-slate-200 pt-6 text-center">
            <p className="text-sm text-slate-600">New to BoardBuddy?{" "}<Link to="/register" className="font-semibold text-brand-700 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">Create an account</Link></p>
            <p className="mt-2 text-xs text-slate-500">Choose Landlord or Tenant when you register.</p>
          </div>
        </div>
      </div>
    </main>
  );
}
