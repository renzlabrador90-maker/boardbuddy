import { useEffect } from "react";
import { NavLink } from "react-router-dom";
import {
  Bell, BedDouble, Building2, ChevronRight, ClipboardList, DoorOpen, LayoutDashboard, LogOut, Receipt,
  UserRound, Users, Wrench, X,
} from "lucide-react";
import { useAuth } from "../context/useAuth";

const groups = [
  { title: "Overview", links: [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  { title: "Property", roles: ["landlord"], links: [
    { to: "/property", label: "Boarding house", icon: Building2 },
    { to: "/rooms", label: "Rooms", icon: DoorOpen },
    { to: "/tenants", label: "Tenants", icon: Users },
    { to: "/applications", label: "Applications", icon: ClipboardList },
  ] },
  { title: "My home", roles: ["tenant"], links: [
    { to: "/my-room", label: "My room", icon: DoorOpen },
  ] },
  { title: "Find a room", roles: ["tenant"], links: [
    { to: "/available-rooms", label: "Available rooms", detail: "Browse rooms & applications", icon: BedDouble, featured: true },
  ] },
  { title: "Finances", links: [
    { to: "/billing", label: "Billing & Payments", icon: Receipt },
  ] },
  { title: "Services", links: [
    { to: "/maintenance", label: "Maintenance", icon: Wrench },
    { to: "/announcements", label: "Announcements", icon: Bell },
  ] },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  useEffect(() => {
    if (!open) return undefined;
    const closeOnEscape = event => { if (event.key === 'Escape') onClose(); };
    document.addEventListener('keydown', closeOnEscape);
    return () => document.removeEventListener('keydown', closeOnEscape);
  }, [open, onClose]);

  return (
    <>
      {open && <button type="button" className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={onClose} aria-label="Close menu" />}
      <aside id="boardbuddy-sidebar" className={`fixed inset-y-0 left-0 z-40 flex w-[min(18rem,calc(100vw-2rem))] flex-col bg-gradient-to-b from-[#123754] via-[#0b2545] to-[#081d37] text-white shadow-xl transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:w-[17rem] lg:shrink-0 lg:translate-x-0 lg:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-5">
          <div className="flex min-w-0 items-center gap-3">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-white p-1 shadow-[0_6px_18px_rgba(0,0,0,0.18)] ring-1 ring-white/30">
              <img src="/boardbuddy-logo.svg" alt="" className="h-full w-full object-contain" />
            </div>
            <div className="min-w-0">
              <p className="text-lg font-extrabold leading-tight tracking-tight">BoardBuddy</p>
              <p className="mt-1 text-[11px] font-bold uppercase tracking-[0.12em] text-teal-100/80">{user.role} portal</p>
            </div>
          </div>
          <button type="button" className="rounded-lg p-2 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white lg:hidden" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-5">
          {groups.filter((group) => !group.roles || group.roles.includes(user.role)).map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-[#b2cbda]">{group.title}</p>
              <div className="space-y-0.5">
                {group.links.map(({ to, label, detail, icon: Icon, featured }) => (
                  <NavLink key={to} to={to} onClick={onClose} className={({ isActive }) => `group relative flex min-h-12 items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-[15px] font-semibold transition-[background-color,color,box-shadow,transform] duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${isActive ? "bg-brand-600 text-white shadow-[0_5px_16px_rgba(0,0,0,0.16)] ring-1 ring-white/20 before:absolute before:bottom-2 before:left-0 before:top-2 before:w-1 before:rounded-r-full before:bg-white" : featured ? "bg-white/5 text-white hover:bg-white/10" : "text-slate-200 hover:translate-x-0.5 hover:bg-white/10 hover:text-white"}`}>
                    {({ isActive }) => <><span className={`grid h-8 w-8 shrink-0 place-items-center rounded-lg transition-colors ${isActive ? "bg-white/20 text-white" : "bg-white/5 text-slate-300 group-hover:bg-white/10 group-hover:text-white"}`}><Icon size={18} strokeWidth={2} aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block truncate">{label}</span>{detail && <span className="mt-0.5 block truncate text-[11px] font-medium text-teal-50/75">{detail}</span>}</span>{featured && <ChevronRight size={16} className="shrink-0 text-teal-50/80 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}</>}
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          <NavLink to="/profile" onClick={onClose} className={({ isActive }) => `flex min-h-14 items-center gap-3 rounded-xl border px-3 py-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${isActive ? "border-brand-400/50 bg-brand-700/40" : "border-white/10 bg-white/5 hover:bg-white/10"}`}>
            {user.photo ? <img src={user.photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-white/20" /> : <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 text-teal-100"><UserRound size={19} aria-hidden="true" /></span>}
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-white">{user.full_name}</span><span className="block text-[11px] text-slate-300">View profile</span></span>
            <ChevronRight size={16} className="shrink-0 text-slate-300" aria-hidden="true" />
          </NavLink>
          <button type="button" onClick={logout} className="flex min-h-11 w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-sm font-semibold text-slate-200 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/5"><LogOut size={18} aria-hidden="true" /></span>Log out
          </button>
        </div>
      </aside>
    </>
  );
}
