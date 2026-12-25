import { Suspense } from "react";
import { requireAccess } from "@/features/access/server";
import { SignOut } from "@/features/access/access-form";
import DashboardView from "./dashboard-view";

async function Dashboard() {
  await requireAccess();
  return <>
    <div className="flex justify-end"><SignOut /></div>
    <DashboardView />
  </>;
}

export default function WorkspacePage() {
  return <Suspense fallback={null}><Dashboard /></Suspense>;
}
