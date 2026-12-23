import type { ComponentProps } from "react";

const tones = {
  success: "bg-success/5 text-success",
  warning: "bg-warning/5 text-warning",
  error: "bg-error/5 text-error",
  info: "bg-info/5 text-info",
};

export function Badge({ tone, children }: { tone: keyof typeof tones; children: string }) {
  return <span className={`rounded px-2 py-1 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function Card({ className = "", ...props }: ComponentProps<"div">) {
  return <div className={`rounded-panel border border-border bg-surface shadow-panel ${className}`} {...props} />;
}

export function Separator({ className = "" }: { className?: string }) {
  return <hr className={`border-border ${className}`} />;
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`min-h-4 animate-pulse rounded bg-border ${className}`} />;
}
