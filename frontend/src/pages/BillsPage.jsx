import { CalendarDays, CircleCheck, Receipt, Wallet } from "lucide-react";
import { EmptyTable, MetricCard, PageHeader, SectionCard } from "../components/AppUI";

export default function BillsPage() {
  return (
    <div>
      <PageHeader eyebrow="Finances" title="Bills & invoices" description="See your current charges, due dates, and billing history in one place." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Current bill" icon={Receipt} />
        <MetricCard label="Outstanding balance" icon={Wallet} />
        <MetricCard label="Next due date" icon={CalendarDays} />
        <MetricCard label="Bills paid" icon={CircleCheck} />
      </div>
      <div className="mt-6">
        <SectionCard title="Billing history" description="Your bill details and payment status will be listed here.">
          <EmptyTable columns={["Invoice", "Billing period", "Amount", "Due date", "Status"]} icon={Receipt} title="No bills to show" description="Bills will appear here when billing records are added." />
        </SectionCard>
      </div>
    </div>
  );
}
