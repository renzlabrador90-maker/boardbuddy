import { ArrowRight, Inbox } from "lucide-react";
import { Link } from "react-router-dom";

export function PageBanner({ eyebrow, title, description, action, children }) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-5 rounded-[24px] bg-gradient-to-r from-[#0b2545] via-[#0b4350] to-[#0e766f] p-6 text-white shadow-[0_14px_30px_rgba(11,37,69,0.15)] sm:p-8">
      <div className="min-w-0 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-100">{eyebrow}</p>
        <h1 className="mt-3 break-words text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-white/85">{description}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}

export function PageHeader({ eyebrow, title, description }) {
  return (
    <div className="mb-7">
      {eyebrow && <p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-brand-700">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{description}</p>
    </div>
  );
}

export function MetricCard({ label, icon: Icon, hint = "No data yet", value }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-medium text-slate-600">{label}</p>
        {Icon && <span className="rounded-xl bg-brand-50 p-2.5 text-brand-700"><Icon size={19} aria-hidden="true" /></span>}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight text-slate-900" aria-label={`${label}: ${value ?? 'no data yet'}`}>{value ?? '—'}</p>
      <p className="mt-1 text-xs text-slate-500">{hint}</p>
    </div>
  );
}

export function SectionCard({ title, description, children, action }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4 sm:px-6">
        <div>
          <h2 className="text-base font-semibold text-slate-900 sm:text-lg">{title}</h2>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function EmptySection({ icon: Icon = Inbox, title, description }) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-8 text-center">
      <span className="rounded-2xl bg-white p-3 text-brand-700 shadow-sm"><Icon size={23} aria-hidden="true" /></span>
      <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}

export function EmptyTable({ columns, icon, title, description }) {
  return (
    <>
      <div className="sm:hidden"><EmptySection icon={icon} title={title} description={description} /></div>
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
        <table className="w-full min-w-[650px] border-collapse text-left">
          <thead className="bg-slate-50">
            <tr>{columns.map((column) => <th key={column} scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">{column}</th>)}</tr>
          </thead>
          <tbody>
            <tr><td colSpan={columns.length} className="border-t border-slate-200 p-4"><EmptySection icon={icon} title={title} description={description} /></td></tr>
          </tbody>
        </table>
      </div>
    </>
  );
}

export function QuickLink({ to, icon: Icon, title, description }) {
  return (
    <Link to={to} className="group flex min-h-24 items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-brand-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600">
      <span className="rounded-xl bg-brand-50 p-3 text-brand-700"><Icon size={21} aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold text-slate-900">{title}</span>
        <span className="mt-0.5 block text-sm text-slate-500">{description}</span>
      </span>
      <ArrowRight size={18} className="text-slate-400 transition group-hover:translate-x-1 group-hover:text-brand-700" aria-hidden="true" />
    </Link>
  );
}
