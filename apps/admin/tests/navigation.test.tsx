import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it } from "vitest";
import { Sidebar } from "@/components/layout/sidebar";
import { admin } from "@/config/admin";
import { groups, overview } from "@/config/navigation";

it("keeps planned names unique and separate from the live Dashboard", () => {
  const planned = [overview.calendar, ...groups.flatMap(group => group.planned)];
  expect(planned).toHaveLength(20);
  expect(new Set(planned).size).toBe(planned.length);
  expect(planned).not.toContain(admin.dashboard.label);
  expect(groups.map(group => group.label)).toEqual([
    "Operations", "Finance", "Reports & Analytics", "Content & alerts", "Administration",
  ]);
});

it("only links to Dashboard and exposes planned items as text", async () => {
  const user = userEvent.setup();
  render(<Sidebar />);
  const nav = within(screen.getByRole("navigation", { name: "Workspace" }));
  expect(nav.getByRole("link", { name: "Dashboard", current: "page" })).toHaveAttribute("href", "/");
  expect(nav.getByText("Calendar").closest("a,button,[tabindex]")).toBeNull();
  for (const { label, planned } of groups) {
    const button = nav.getByRole("button", { name: label, expanded: false });
    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(nav.getAllByRole("list")).toHaveLength(1);
    const items = within(nav.getByRole("list", { name: `Planned ${label}` }));
    expect(items.getAllByRole("listitem").map(item => item.textContent)).toEqual(planned);
    expect(items.queryByRole("button")).toBeNull();
    expect(nav.getAllByRole("link")).toHaveLength(1);
  }
});
