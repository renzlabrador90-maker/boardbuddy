import { Building2, Mail, UserRound } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { EmptySection, PageHeader, SectionCard } from "../components/AppUI";

export default function ProfilePage() {
  const { user } = useAuth();
  const isLandlord = user.role === "landlord";

  return (
    <div>
      <PageHeader eyebrow="Account" title="My profile" description="View your BoardBuddy account and related details." />
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-2xl font-bold text-brand-800" aria-hidden="true">
          {user.full_name.charAt(0).toUpperCase()}
        </span>
        <div className="min-w-0">
          <h2 className="text-xl font-bold text-slate-900">{user.full_name}</h2>
          <p className="mt-1 flex items-center gap-2 break-all text-sm text-slate-600"><Mail size={16} aria-hidden="true" />{user.email}</p>
          <span className="mt-3 inline-flex rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold capitalize text-brand-800">{user.role} account</span>
        </div>
      </div>
      <div className="grid gap-5 xl:grid-cols-2">
        <SectionCard title="Account information" description="Details from your BoardBuddy account.">
          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Full name</dt><dd className="mt-2 break-words font-medium text-slate-900">{user.full_name}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Account role</dt><dd className="mt-2 font-medium capitalize text-slate-900">{user.role}</dd></div>
            <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2"><dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">Email address</dt><dd className="mt-2 break-all font-medium text-slate-900">{user.email}</dd></div>
          </dl>
        </SectionCard>
        <SectionCard title={isLandlord ? "Property details" : "Room & tenancy"} description={isLandlord ? "Your property information will appear here." : "Your room assignment and tenancy details will appear here."}>
          <EmptySection icon={isLandlord ? Building2 : UserRound} title={isLandlord ? "No property details yet" : "No room details yet"} description="Details will appear here when they are added." />
        </SectionCard>
      </div>
    </div>
  );
}
