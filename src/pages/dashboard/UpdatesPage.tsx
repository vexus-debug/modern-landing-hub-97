import { PageHeader } from "@/components/dashboard/PageHeader";
import { UpdatesTimeline } from "@/components/updates/UpdatesTimeline";
import { dentalUpdates } from "@/data/updates/dentalUpdates";

export default function UpdatesPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Updates" description="New features, bug fixes and improvements to the clinic dashboard." />
      <UpdatesTimeline updates={dentalUpdates} />
    </div>
  );
}
