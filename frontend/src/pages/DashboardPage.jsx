import { Bell, CreditCard, DoorOpen, Receipt, Wallet, Wrench } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { EmptySection, MetricCard, PageHeader, QuickLink, SectionCard } from "../components/AppUI";

export default function DashboardPage() {
  const { user } = useAuth();
  const isLandlord = user.role === "landlord";
  const firstName = user.full_name.trim().split(/\s+/)[0];
  const metrics = isLandlord
    ? [
        { label: "Rent collected", icon: Wallet },
        { label: "Occupied rooms", icon: DoorOpen },
        { label: "Unpaid bills", icon: Receipt },
        { label: "Open requests", icon: Wrench },
      ]
    : [
        { label: "Current room", icon: DoorOpen },
        { label: "Next bill", icon: Receipt },
        { label: "Outstanding balance", icon: Wallet },
        { label: "Open requests", icon: Wrench },
      ];

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Overview" title="Dashboard" description="Your BoardBuddy overview in one place." />

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#0b2545] to-brand-800 p-6 text-white shadow-sm sm:p-8">
        <div>
          <p className="text-sm font-medium text-brand-100">Welcome back</p>
          <h2 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Hi, {firstName}.</h2>
          <p className="mt-2 max-w-xl text-sm leading-6 text-white/80">
            {isLandlord ? "Your property details and activity will appear here as you add them." : "Your room, bills, and updates will appear here when they are available."}
          </p>
        </div>
        <span className="rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium capitalize">{user.role} account</span>
      </section>

      <section aria-label="Overview figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => <MetricCard key={metric.label} {...metric} />)}
      </section>

      <section aria-labelledby="quick-links-heading">
        <h2 id="quick-links-heading" className="mb-4 text-lg font-semibold text-slate-900">Go to</h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <QuickLink to="/bills" icon={Receipt} title="Bills" description="View billing details" />
          <QuickLink to="/payments" icon={CreditCard} title="Payments" description="View payment history" />
          <QuickLink to="/maintenance" icon={Wrench} title="Maintenance" description="Track repair requests" />
          <QuickLink to="/announcements" icon={Bell} title="Announcements" description="Read property updates" />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <SectionCard title="Recent payments" description="Your latest payment activity will appear here.">
          <EmptySection icon={CreditCard} title="No payments to show" description="Payment records will appear here once they are added." />
        </SectionCard>
        <div className="grid gap-5">
          <SectionCard title="Maintenance" description="See the progress of repair requests.">
            <EmptySection icon={Wrench} title="No requests to show" description="Maintenance requests will appear here once they are added." />
          </SectionCard>
          <SectionCard title="Announcements" description="Stay up to date with property notices.">
            <EmptySection icon={Bell} title="No announcements yet" description="New notices will appear here when they are posted." />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
