import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";

type StateProps = { title: string; description: string; action?: ReactNode };

export function EmptyState({ title, description, artwork, action }: StateProps & { artwork?: ReactNode }) {
  return (
    <div className="flex flex-col items-center px-5 py-14 text-center sm:py-20">
      {artwork}
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-2 max-w-sm text-balance text-[0.9375rem] leading-6 text-secondary">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({ title, description, action }: StateProps) {
  return (
    <div role="alert" className="flex items-start gap-3 p-5">
      <CircleAlert aria-hidden className="shrink-0 text-error" />
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mb-3 text-sm text-secondary">{description}</p>
        {action}
      </div>
    </div>
  );
}

export function PageHeader({ title, action }: { title: string; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold tracking-tight sm:text-[2.125rem]">{title}</h1>
      {action}
    </div>
  );
}
