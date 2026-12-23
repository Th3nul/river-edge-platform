import { Card } from "@/components/ui/surfaces";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { admin } from "@/config/admin";
import { RiverScene } from "./river-scene";

export default function WorkspacePage() {
  return (
    <>
      <PageHeader title={admin.dashboard.label} />
      <Card>
        <EmptyState
          artwork={<RiverScene />}
          title="No activity to show yet"
          description="Reservations and daily operations will appear here once the workspace is connected."
        />
      </Card>
    </>
  );
}
