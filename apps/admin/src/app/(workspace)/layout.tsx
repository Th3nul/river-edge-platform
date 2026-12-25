import { Suspense, type ReactNode } from "react";
import { WorkspaceShell } from "@/components/layout/workspace-shell";
import { requireAccess } from "@/features/access/server";

async function ProtectedShell({ children }: { children: ReactNode }) {
  await requireAccess();
  return <WorkspaceShell>{children}</WorkspaceShell>;
}

export default function WorkspaceLayout({ children }: { children: ReactNode }) {
  return <Suspense fallback={<p role="status">Checking access...</p>}>
    <ProtectedShell>{children}</ProtectedShell>
  </Suspense>;
}
