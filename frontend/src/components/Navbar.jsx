import { useState } from "react";
import { ArrowLeft, Menu } from "lucide-react";
import { Link, useLocation, useNavigate, useNavigationType } from "react-router-dom";
import { useAuth } from "../context/useAuth";

const titles = {
  'my-room': 'My room',
  property: "Boarding house",
  dashboard: "Dashboard", rooms: "Rooms", tenants: "Tenants", bills: "Bills",
  payments: "Payments", billing: "Billing & Payments", maintenance: "Maintenance", announcements: "Announcements", profile: "Profile", applications: "Applications", 'available-rooms': 'Available rooms',
};

export default function Navbar({ onMenu }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const navigationType = useNavigationType();
  const section = location.pathname.split("/")[1];
  const route = location.pathname + location.search;
  const [historyState, setHistoryState] = useState(() => ({ route, pages: [route] }));
  let currentHistory = historyState;
  if (historyState.route !== route) {
    const earlier = navigationType === "POP" ? historyState.pages.lastIndexOf(route) : -1;
    const pages = earlier >= 0 ? historyState.pages.slice(0, earlier + 1) : [...historyState.pages, route];
    currentHistory = { route, pages };
    setHistoryState(currentHistory);
  }
  const canGoBack = currentHistory.pages.length > 1;

  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 shadow-[0_2px_12px_rgba(11,37,69,0.04)] backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button type="button" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-brand-600 lg:hidden" onClick={onMenu} aria-label="Open menu" aria-controls="boardbuddy-sidebar"><Menu size={22} /></button>
        <img src="/boardbuddy-logo.svg" alt="" className="h-8 w-8 shrink-0 rounded-lg lg:hidden" />
        <button type="button" onClick={() => navigate(-1)} disabled={!canGoBack} aria-label="Go back to the previous page" title={canGoBack ? "Back" : "No previous BoardBuddy page"} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-brand-200 bg-brand-50 text-brand-800 transition hover:bg-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700 disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400 disabled:opacity-70"><ArrowLeft size={18} aria-hidden="true" /></button>
        <p className="truncate text-sm text-slate-500"><span className="hidden sm:inline">BoardBuddy <span className="mx-2 text-slate-300">/</span></span><span className="font-semibold text-slate-900">{titles[section] || "BoardBuddy"}</span></p>
      </div>
      <div className="flex min-w-0 items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="max-w-40 truncate text-sm font-semibold text-slate-900">{user.full_name}</p>
          <p className="text-xs capitalize text-slate-500">{user.role}</p>
        </div>
        <Link to="/profile" aria-label="View profile" className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700">{user.photo ? <img src={user.photo} alt="" className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-brand-100" /> : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-800" aria-hidden="true">{user.full_name.charAt(0).toUpperCase()}</span>}</Link>
      </div>
    </header>
  );
}
