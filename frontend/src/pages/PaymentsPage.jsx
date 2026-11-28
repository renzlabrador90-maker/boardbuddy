import { CalendarDays, CircleCheck, CreditCard, Wallet } from "lucide-react";
import { EmptyTable, MetricCard, PageHeader, SectionCard } from "../components/AppUI";

export default function PaymentsPage() {
  return (
    <div>
      <PageHeader eyebrow="Finances" title="Payments" description="Review payments and check their status when records are available." />
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Total paid" icon={Wallet} />
        <MetricCard label="Latest payment" icon={CalendarDays} />
        <MetricCard label="Verified payments" icon={CircleCheck} />
      </div>
      <div className="mt-6">
        <SectionCard title="Payment history" description="Payment dates, methods, amounts, and receipts will appear here.">
          <EmptyTable columns={["Reference", "Date", "Amount", "Method", "Status"]} icon={CreditCard} title="No payments to show" description="Your payment history will appear here when transactions are recorded." />
        </SectionCard>
      </div>
    </div>
  );
}
