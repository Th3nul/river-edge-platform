import {
  CalendarDays, ChartNoAxesCombined, ClipboardList,
  FolderOpen, Settings, Wallet, type LucideIcon,
} from "lucide-react";

type NavigationGroup = {
  label: string;
  icon: LucideIcon;
  planned: readonly string[];
};

export const overview = { label: "Overview", calendar: "Calendar", icon: CalendarDays };

export const groups: readonly NavigationGroup[] = [
  {
    label: "Operations",
    icon: ClipboardList,
    planned: ["Reservations", "Guests", "Check-in / Check-out", "Rooms", "Availability"],
  },
  {
    label: "Finance",
    icon: Wallet,
    planned: ["Invoices", "Payments", "Income", "Expenses", "Budgets", "Financial overview"],
  },
  { label: "Reports & Analytics", icon: ChartNoAxesCombined, planned: ["Analytics", "Reports"] },
  { label: "Content & alerts", icon: FolderOpen, planned: ["Documents", "Website content", "Notifications"] },
  { label: "Administration", icon: Settings, planned: ["Administrators", "Audit history", "Settings"] },
];
