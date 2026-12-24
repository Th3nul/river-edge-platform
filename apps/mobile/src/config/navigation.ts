export const tabs = [
  { name: "index", label: "Home" },
  { name: "calendar", label: "Calendar" },
  { name: "finance", label: "Finance" },
  { name: "more", label: "More" },
] as const;

export const actions = ["New reservation", "Record payment", "Add expense", "Scan receipt", "Record income"] as const;

export const management = {
  Operations: ["Reservations", "Guests", "Rooms", "Check-in and checkout", "Availability"],
  Finance: ["Invoices", "Payments", "Expenses", "Budgets"],
  Management: ["Documents", "Reports and analytics", "Notifications", "Website content"],
  Administration: ["Account", "Security", "Settings", "Help"],
} as const;
