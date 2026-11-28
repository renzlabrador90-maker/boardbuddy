import { CircleCheck, Clock3, ClipboardList, Wrench } from "lucide-react";
import { EmptySection, MetricCard, PageHeader, SectionCard } from "../components/AppUI";

export default function MaintenancePage() {
  return (
    <div>
      <PageHeader eyebrow="Services" title="Maintenance" description="Keep track of repair issues and their progress." />
      <div className="grid gap-4 sm:grid-cols-3">
        <MetricCard label="Open requests" icon={ClipboardList} />
        <MetricCard label="In progress" icon={Clock3} />
        <MetricCard label="Resolved" icon={CircleCheck} />
      </div>
      <div className="mt-6">
        <SectionCard title="Maintenance requests" description="Issue details and status updates will appear here.">
          <EmptySection icon={Wrench} title="No requests to show" description="Maintenance requests will appear here once they are added." />
        </SectionCard>
      </div>
    </div>
  );
}
