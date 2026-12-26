import { Suspense } from "react";
import { requireAccess } from "@/features/access/server";
import { SessionNotice, SignOut } from "@/features/access/access-form";
import DashboardView from "./dashboard-view";

async function Dashboard() {
  await requireAccess();
  return <>
    <div className="flex flex-wrap items-center justify-end gap-3">
      <SessionNotice />
      <SignOut />
    </div>
    <DashboardView />
  </>;
}

export default function WorkspacePage() {
  return <Suspense fallback={null}><Dashboard /></Suspense>;
}
