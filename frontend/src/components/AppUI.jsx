import { Inbox } from "lucide-react";

export function PageBanner({ eyebrow, title, description, action, children }) {
  return (
    <header className="relative flex flex-wrap items-center justify-between gap-5 overflow-hidden rounded-[24px] border border-white/10 bg-gradient-to-r from-[#0b2545] via-[#0d4551] to-[#087b72] p-6 text-white shadow-[0_16px_36px_rgba(11,37,69,0.14)] sm:p-8 lg:p-9">
      <div className="min-w-0 max-w-2xl">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-teal-100">{eyebrow}</p>
        <h1 className="mt-2 break-words text-3xl font-bold tracking-tight sm:text-[2.15rem]">{title}</h1>
        <p className="mt-2 max-w-xl text-[15px] leading-6 text-white/90">{description}</p>
        {children && <div className="mt-4">{children}</div>}
      </div>
      {action && <div className="flex flex-wrap items-center gap-2">{action}</div>}
    </header>
  );
}

export function SectionCard({ title, description, children, action }) {
  return (
    <section className="overflow-hidden rounded-[22px] border border-slate-200 bg-white shadow-[0_10px_28px_rgba(11,37,69,0.07)]">
      <div className="h-1 bg-gradient-to-r from-brand-500 via-brand-700 to-[#0b2545]" />
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-gradient-to-r from-white to-[#f3faf8] px-5 py-5 sm:px-6">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-[#0b2545]">{title}</h2>
          {description && <p className="mt-1 text-sm leading-6 text-slate-600">{description}</p>}
        </div>
        {action}
      </div>
      <div className="p-5 sm:p-6">{children}</div>
    </section>
  );
}

export function EmptySection({ icon: Icon = Inbox, title, description }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-xl border border-dashed border-brand-200 bg-gradient-to-br from-[#f2faf7] to-[#f8fbfc] px-5 py-7 text-center">
      <span className="rounded-2xl bg-white p-3 text-brand-700 shadow-[0_5px_16px_rgba(8,123,114,0.10)]"><Icon size={23} aria-hidden="true" /></span>
      <h3 className="mt-4 font-bold text-[#0b2545]">{title}</h3>
      <p className="mt-1 max-w-sm text-sm leading-6 text-slate-500">{description}</p>
    </div>
  );
}
