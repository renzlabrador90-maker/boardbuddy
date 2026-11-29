import { Bell, CreditCard, DoorOpen, Receipt, Wallet, Wrench } from "lucide-react";
import { useEffect, useState } from 'react';
import api from '../services/api';
import { Notice } from '../components/RecordForm';
import { errorMessage, pesos } from '../services/records';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from "../context/useAuth";
import { EmptySection, MetricCard, PageHeader, QuickLink, SectionCard } from "../components/AppUI";

export default function DashboardPage() {
  const { user } = useAuth();
  const isLandlord = user.role === "landlord";
  const [overview,setOverview] = useState(null);
  const [error,setError] = useState('');
  const [finance,setFinance] = useState(null);
  useEffect(() => { api.get('/finance').then(({data})=>setFinance(data)).catch(e=>setError(errorMessage(e))); },[]);
  useEffect(() => { api.get('/property-overview').then(({data})=>setOverview(data)).catch(e=>setError(errorMessage(e))); },[]);
  const firstName = user.full_name.trim().split(/\s+/)[0];
  const metrics = isLandlord
    ? [
        { label: "Payments collected", icon: Wallet, value: finance ? pesos(finance.summary.collected) : undefined, hint: 'All confirmed payments' },
        { label: "Occupied rooms", icon: DoorOpen, value: overview?.occupied, hint: overview ? `${overview.rooms} rooms · ${Number(overview.capacity)-Number(overview.tenants)} spaces available` : 'Loading room details' },
        { label: "Unpaid bills", icon: Receipt, value: finance?.summary.unpaid_bills, hint: finance ? `${finance.summary.overdue} overdue · ${finance.summary.due_soon} due soon` : 'Loading bills' },
        { label: "Open requests", icon: Wrench },
      ]
    : [
        { label: "Current room", icon: DoorOpen, value: overview?.room, hint: 'View your Profile for tenancy details' },
        { label: "Next due date", icon: Receipt, value: finance ? finance.summary.next_due || 'None' : undefined, hint: 'Earliest unpaid due date' },
        { label: "Outstanding balance", icon: Wallet, value: finance ? pesos(finance.summary.outstanding) : undefined, hint: 'Confirmed payments deducted' },
        { label: "Open requests", icon: Wrench },
      ];

  return (
    <div className="space-y-7">
      <PageHeader eyebrow="Overview" title="Dashboard" description="Your BoardBuddy overview in one place." />
      <Notice error={error} />

      <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-gradient-to-r from-[#0b2545] to-brand-800 p-6 text-white shadow-sm sm:p-8">
        <div>
          {user.photo && <img src={user.photo} alt="Your profile" className="mb-4 h-16 w-16 rounded-2xl object-cover ring-4 ring-white/20" />}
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
          {!isLandlord && <QuickLink to="/my-room" icon={DoorOpen} title="My room" description="View your room and house rules" />}
          {isLandlord && <QuickLink to="/property" icon={DoorOpen} title="Boarding house" description="Set up your property" />}
          {isLandlord && <QuickLink to="/rooms" icon={DoorOpen} title="Rooms" description="Manage rooms and capacity" />}
          {isLandlord && <QuickLink to="/tenants" icon={DoorOpen} title="Tenants" description="Invite and assign tenants" />}
          <QuickLink to="/bills" icon={Receipt} title="Bills" description="View billing details" />
          <QuickLink to="/payments" icon={CreditCard} title="Payments" description="View payment history" />
          <QuickLink to="/maintenance" icon={Wrench} title="Maintenance" description="Track repair requests" />
          <QuickLink to="/announcements" icon={Bell} title="Announcements" description="Read property updates" />
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <SectionCard title="Recent payments" description="Your latest payment submissions and confirmations.">
          {!finance ? <p role="status">Payment records are not loaded yet.</p> : !finance.payments.length ? <EmptySection icon={CreditCard} title="No payments to show" description="Payment records will appear here once they are added." /> : <div className="space-y-4">{finance.payments.slice(0,5).map(p=><div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4"><div><p className="font-semibold">{p.title} · {pesos(p.amount)}</p><p className="text-sm text-slate-500">{p.method} · {isLandlord?p.full_name:p.billing_period}</p></div><StatusBadge status={p.status}/></div>)}</div>}
          {finance && <div className="mt-6 rounded-xl bg-slate-50 p-4"><h3 className="text-sm font-semibold">Bill payment progress</h3><p className="mt-2 text-sm text-slate-600">{pesos(finance.summary.collected)} confirmed · {pesos(finance.summary.outstanding)} remaining</p><progress className="mt-3 h-3 w-full accent-teal-600" aria-label="Total billed amount paid" value={finance.summary.collected} max={finance.summary.collected+finance.summary.outstanding || 1}/><p className="mt-2 text-xs text-slate-500">Pending confirmation: {pesos(finance.summary.pending)}. Included in the remaining balance.</p></div>}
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
