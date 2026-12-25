import { WorkspaceShell } from "@/components/layout/workspace-shell";
import DashboardView from "@/app/(workspace)/dashboard-view";

export default function ShellFixture() {
  return <WorkspaceShell><DashboardView /></WorkspaceShell>;
}
