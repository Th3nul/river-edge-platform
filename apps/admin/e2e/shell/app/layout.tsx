import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { ReactNode } from "react";
import "./fixture.css";
import { admin } from "@/config/admin";

export const metadata = { title: admin.title, robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en" className={[GeistSans.variable, GeistMono.variable].join(" ")}>
    <body className="min-h-dvh bg-background font-sans text-foreground antialiased">{children}</body>
  </html>;
}
