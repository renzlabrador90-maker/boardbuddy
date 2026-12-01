import { Menu } from "lucide-react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const titles = {
  'my-room': 'My room',
  property: "Boarding house",
  dashboard: "Dashboard", rooms: "Rooms", tenants: "Tenants", bills: "Bills",
  payments: "Payments", billing: "Billing & Payments", maintenance: "Maintenance", announcements: "Announcements", profile: "Profile",
};

export default function Navbar({ onMenu }) {
  const { user } = useAuth();
  const section = useLocation().pathname.split("/")[1];

  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 lg:hidden" onClick={onMenu} aria-label="Open menu"><Menu size={22} /></button>
        <p className="truncate text-sm text-slate-500"><span className="hidden sm:inline">BoardBuddy <span className="mx-2 text-slate-300">/</span></span><span className="font-semibold text-slate-900">{titles[section] || "BoardBuddy"}</span></p>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-40 truncate text-sm font-semibold text-slate-900">{user.full_name}</p>
          <p className="text-xs capitalize text-slate-500">{user.role}</p>
        </div>
        {user.photo ? <img src={user.photo} alt="Your profile" className="h-9 w-9 shrink-0 rounded-full object-cover" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</span>}
      </div>
    </header>
  );
}
