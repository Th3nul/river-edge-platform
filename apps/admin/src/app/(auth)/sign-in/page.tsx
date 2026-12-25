import { Suspense } from "react";
import { connection } from "next/server";
import { admin } from "@/config/admin";
import { AccessForm } from "@/features/access/access-form";
import { configured } from "@/features/access/server";
import { RiverScene } from "../../(workspace)/river-scene";

export const metadata = { title: "Sign in" };

async function Form() {
  await connection();
  return <AccessForm ready={configured()} />;
}

export default function SignInPage() {
  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] bg-surface lg:grid-cols-[44%_1fr] lg:grid-rows-1">
      <section aria-label="Property" className="flex flex-col bg-soft px-gutter py-6 lg:py-12">
        <div className="flex items-center gap-3 text-lg font-semibold tracking-tight text-primary">
          <svg width="36" height="32" viewBox="0 0 36 32" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M2 14 18 4l16 10M2 21q8-5 16-1t16-1M2 27q8-5 16-1t16-1" />
          </svg>
          {admin.brand}
        </div>
        <div className="my-auto hidden w-full max-w-lg self-center lg:block [&_svg]:w-full" aria-hidden>
          <RiverScene />
        </div>
      </section>
      <div className="flex min-w-0 items-start justify-center px-gutter pt-[clamp(2.5rem,8svh,5rem)] pb-10 md:items-center md:py-12">
        <Suspense fallback={<p role="status">Preparing sign-in...</p>}><Form /></Suspense>
      </div>
    </main>
  );
}
