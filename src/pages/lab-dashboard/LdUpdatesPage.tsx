import { PageHeader } from "@/components/dashboard/PageHeader";
import { UpdatesTimeline } from "@/components/updates/UpdatesTimeline";
import { labUpdates } from "@/data/updates/labUpdates";

export default function LdUpdatesPage() {
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader title="Updates" description="New features, bug fixes and improvements to the lab dashboard." />
      <UpdatesTimeline updates={labUpdates} />
    </div>
  );
}
