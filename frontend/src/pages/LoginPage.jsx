import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Building2 } from "lucide-react";
import { useAuth } from "../context/useAuth";
import GoogleButton from "../components/GoogleButton";

export default function LoginPage() {
  const { user, login, googleSignIn } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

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
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-4 sm:p-6">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl lg:grid-cols-[0.9fr_1.1fr]">
        <div className="relative flex flex-col justify-between overflow-hidden bg-[#0b2545] p-7 text-white sm:p-10 lg:min-h-[600px] lg:p-12">
          <div className="relative z-10 flex items-center gap-3">
            <span className="rounded-xl bg-brand-600 p-2.5"><Building2 size={24} aria-hidden="true" /></span>
            <div>
              <p className="text-lg font-bold leading-tight">BoardBuddy</p>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-300">Boarding house portal</p>
            </div>
          </div>
          <div className="relative z-10 mt-10 hidden lg:block">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-300">All in one place</p>
            <h2 className="mt-4 max-w-sm text-4xl font-bold leading-tight tracking-tight">Manage rooms, payments, and updates with ease.</h2>
            <p className="mt-5 max-w-sm text-base leading-7 text-slate-300">Everything you need for your BoardBuddy account is here.</p>
          </div>
          <p className="relative z-10 mt-6 hidden text-xs text-slate-400 lg:block">BoardBuddy</p>
          <div className="pointer-events-none absolute -bottom-32 -right-20 h-72 w-72 rounded-full bg-brand-600/20 blur-3xl" aria-hidden="true" />
        </div>

        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand-700">Welcome back</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Login to BoardBuddy</h1>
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
              <input id="login-password" type="password" name="password" autoComplete="current-password" required value={form.password} onChange={handleChange} className="min-h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:outline-none focus:ring-4 focus:ring-brand-100" placeholder="Enter your password" />
            </div>
            <button type="submit" disabled={loading} className="min-h-12 w-full rounded-lg bg-brand-600 px-4 font-semibold text-white transition hover:bg-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:opacity-60">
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
