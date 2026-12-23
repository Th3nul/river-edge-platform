import { ChevronRight, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { IconButton } from "@/components/ui/button";
import { admin } from "@/config/admin";
import { overview } from "@/config/navigation";
import { LocalDate } from "./local-date";

type HeaderProps = {
  compact: boolean;
  toggle: () => void;
  showDrawer: () => void;
};

export function WorkspaceHeader({ compact, toggle, showDrawer }: HeaderProps) {
  return (
    <header className="flex h-header items-center border-b border-border bg-surface">
      <div className="frame flex items-center gap-3 text-sm">
        <IconButton
          className="-ml-3 max-md:hidden!"
          icon={compact ? PanelLeftOpen : PanelLeftClose}
          label={compact ? "Expand sidebar" : "Collapse sidebar"}
          aria-controls="sidebar"
          aria-expanded={!compact}
          onClick={toggle}
        />
        <IconButton
          className="-ml-3 md:hidden!"
          icon={Menu}
          label="Open navigation"
          aria-haspopup="dialog"
          aria-controls="navigation"
          onClick={(event) => {
            // WebKit does not focus a button on pointer activation.
            event.currentTarget.focus();
            showDrawer();
          }}
        />
        <div className="hidden items-center gap-3 md:flex">
          <span className="h-5 w-px bg-border" />
          <span className="text-secondary">{overview.label}</span>
          <ChevronRight size={14} aria-hidden className="text-secondary" />
          <span className="font-medium">{admin.dashboard.label}</span>
        </div>
        <LocalDate />
        <span className="truncate text-base font-semibold tracking-tight text-primary md:hidden">
          {admin.brand}
        </span>
      </div>
    </header>
  );
}
