import { NavLink } from "react-router-dom";
import {
  Bell, BedDouble, Building2, ClipboardList, DoorOpen, LayoutDashboard, LogOut, Receipt,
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
    { to: "/available-rooms", label: "Available rooms", icon: BedDouble },
  ] },
  { title: "Finances", links: [
    { to: "/billing", label: "Billing & Payments", icon: Receipt },
  ] },
  { title: "Services", links: [
    { to: "/maintenance", label: "Maintenance", icon: Wrench },
    { to: "/announcements", label: "Announcements", icon: Bell },
  ] },
  { title: "Account", links: [{ to: "/profile", label: "Profile", icon: UserRound }] },
];

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();

  return (
    <>
      {open && <button type="button" className="fixed inset-0 z-30 bg-slate-950/50 lg:hidden" onClick={onClose} aria-label="Close menu" />}
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-[#0b2545] text-white shadow-xl transition-transform lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0 lg:shadow-none ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-brand-600 p-2 text-white"><Building2 size={22} aria-hidden="true" /></span>
            <div>
              <p className="font-bold leading-tight tracking-tight">BoardBuddy</p>
              <p className="mt-0.5 text-[11px] font-medium uppercase tracking-[0.14em] text-slate-300">{user.role} portal</p>
            </div>
          </div>
          <button type="button" className="rounded-lg p-2 text-slate-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white lg:hidden" onClick={onClose} aria-label="Close menu"><X size={20} /></button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-6">
          {groups.filter((group) => !group.roles || group.roles.includes(user.role)).map((group) => (
            <div key={group.title}>
              <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">{group.title}</p>
              <div className="space-y-1">
                {group.links.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} onClick={onClose} className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${isActive ? "bg-brand-600 text-white" : "text-slate-200 hover:bg-white/10 hover:text-white"}`}>
                    <Icon size={19} aria-hidden="true" /><span>{label}</span>
                  </NavLink>
                ))}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button type="button" onClick={logout} className="flex min-h-10 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <LogOut size={19} aria-hidden="true" />Log out
          </button>
        </div>
      </aside>
    </>
  );
}
