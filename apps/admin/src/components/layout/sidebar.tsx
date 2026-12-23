import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ChevronDown, Clock3, LayoutDashboard, X } from "lucide-react";
import icon from "@/app/icon.svg";
import { IconButton } from "@/components/ui/button";
import { Tooltip } from "@/components/ui/tooltip";
import { admin } from "@/config/admin";
import { groups, overview } from "@/config/navigation";

type SidebarProps = {
  compact?: boolean;
  expand?: () => void;
  close?: () => void;
};

export function Sidebar({ compact = false, expand, close }: SidebarProps) {
  const [opened, setOpened] = useState<string | null>(null);
  const labelClass = compact ? "sr-only" : "";
  const Calendar = overview.icon;

  return (
    <div className="sidebar flex h-full min-h-0 flex-col">
      <div className="flex h-header shrink-0 items-center gap-3 overflow-hidden border-b border-sidebar-line px-5">
        <Image src={icon} width={36} height={36} alt="" className="shrink-0" />
        <span className={`truncate font-semibold tracking-tight ${labelClass}`}>{admin.brand}</span>
        {close && <IconButton label="Close navigation" icon={X} onClick={close} className="ml-auto" />}
      </div>
      <nav aria-label="Workspace" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3.5 py-6">
        <p className={compact ? "sr-only" : "mb-3 px-3.5 text-xs font-medium text-sidebar-muted"}>
          {overview.label}
        </p>
        <Tooltip label={compact ? admin.dashboard.label : undefined}>
          <Link className="nav-row" aria-current="page" href={admin.dashboard.href} onNavigate={close}>
            <LayoutDashboard size={20} aria-hidden />
            <span className={labelClass}>{admin.dashboard.label}</span>
          </Link>
        </Tooltip>
        <Tooltip label={compact ? "Calendar (planned)" : undefined}>
          <span className="nav-row mt-1 text-sidebar-muted" role={compact ? "img" : undefined} aria-label={compact ? "Calendar (planned)" : undefined} tabIndex={compact ? 0 : undefined}>
            <Calendar size={20} aria-hidden />
            <span className={labelClass}>{overview.calendar} <span className="sr-only">(planned)</span></span>
            {!compact && <Clock3 size={14} aria-hidden className="ml-auto" />}
          </span>
        </Tooltip>
        <div className="mt-5 space-y-1 border-t border-sidebar-line pt-5">
          {groups.map(({ label, icon: Icon, planned }) => {
            const open = !compact && label === opened;
            return (
              <div key={label}>
                <Tooltip label={compact ? label : undefined}>
                  <button
                    className="nav-row"
                    aria-expanded={open}
                    onClick={() => {
                      if (compact) expand?.();
                      setOpened(open ? null : label);
                    }}
                  >
                    <Icon size={20} aria-hidden />
                    <span className={labelClass}>{label}</span>
                    {!compact && <ChevronDown size={16} aria-hidden className={`ml-auto text-sidebar-muted ${open ? "rotate-180" : ""}`} />}
                  </button>
                </Tooltip>
                {open && (
                  <ul aria-label={`Planned ${label}`} className="ml-6 border-l border-sidebar-line py-1 pl-6 text-sm text-sidebar-muted">
                    {planned.map((item) => (
                      <li key={item} className="flex min-h-10 items-center justify-between gap-2 py-1 pr-3.5">
                        {item}<Clock3 aria-hidden size={14} className="shrink-0" />
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </nav>
      <Tooltip label={compact ? "Planned features" : undefined}>
        <div className="flex h-16 items-center gap-3 border-t border-sidebar-line px-7 text-xs text-sidebar-muted">
          <Clock3 size={18} aria-hidden className="shrink-0" />
          <span className={labelClass}>Planned features</span>
        </div>
      </Tooltip>
    </div>
  );
}
