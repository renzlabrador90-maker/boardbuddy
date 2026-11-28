import { Bell, Pin } from "lucide-react";
import { EmptySection, PageHeader, SectionCard } from "../components/AppUI";

export default function AnnouncementsPage() {
  return (
    <div>
      <PageHeader eyebrow="Community" title="Announcements" description="Read updates, reminders, and important notices from your property." />
      <div className="grid gap-5 xl:grid-cols-[1.1fr_1.9fr]">
        <SectionCard title="Pinned notices" description="Important announcements stay easy to find.">
          <EmptySection icon={Pin} title="No pinned notices" description="Important notices will appear here when they are posted." />
        </SectionCard>
        <SectionCard title="All announcements" description="The latest property updates will appear here.">
          <EmptySection icon={Bell} title="No announcements yet" description="There are no announcements to display right now." />
        </SectionCard>
      </div>
    </div>
  );
}
