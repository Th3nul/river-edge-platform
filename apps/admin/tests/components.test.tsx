import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { X } from "lucide-react";
import { expect, it, vi } from "vitest";
import { Button, IconButton } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { Tooltip } from "@/components/ui/tooltip";

it.each(["primary", "outline", "ghost"] as const)(
  "%s buttons activate by keyboard without submitting and respect disabled",
  async (variant) => {
    const user = userEvent.setup();
    const click = vi.fn();
    const view = render(<Button variant={variant} onClick={click}>Continue</Button>);
    const button = screen.getByRole("button", { name: "Continue" });
    expect(button).toHaveAttribute("type", "button");
    await user.tab();
    await user.keyboard("{Enter}");
    expect(click).toHaveBeenCalledOnce();
    view.rerender(<Button variant={variant} disabled onClick={click}>Continue</Button>);
    expect(button).toBeDisabled();
    await user.click(button);
    expect(click).toHaveBeenCalledOnce();
  },
);

it("names icon controls independently of dismissible tooltips", async () => {
  const user = userEvent.setup();
  render(
    <Tooltip label="Close panel">
      <IconButton label="Close panel" icon={X} />
    </Tooltip>,
  );
  const button = screen.getByRole("button", { name: "Close panel" });
  await user.tab();
  expect(screen.getByRole("tooltip")).toHaveTextContent("Close panel");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("tooltip")).toBeNull();
  expect(button).toHaveFocus();
  await user.tab();
  await user.hover(button);
  expect(screen.getByRole("tooltip")).toBeVisible();
  await user.unhover(button);
  expect(screen.queryByRole("tooltip")).toBeNull();
});

it("preserves input hints and removes stale validation errors", () => {
  const field = (error?: string) => (
    <>
      <p id="hint">Use a short title.</p>
      <Input id="title" label="Title" aria-describedby="hint" error={error} />
    </>
  );
  const view = render(field("Required"));
  const input = screen.getByRole("textbox", { name: "Title" });
  expect(input).toBeInvalid();
  expect(input).toHaveAccessibleDescription("Use a short title. Required");
  view.rerender(field());
  expect(input).toBeValid();
  expect(input).toHaveAccessibleDescription("Use a short title.");
  expect(screen.queryByText("Required")).toBeNull();
});

it("presents an empty state without an alert or inactive action", () => {
  render(<EmptyState title="Disconnected" description="Connect to load content." />);
  expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Disconnected");
  expect(screen.getByText("Connect to load content.")).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByRole("button")).toBeNull();
});

it("announces errors and allows an explicit recovery action", async () => {
  const retry = vi.fn();
  render(<ErrorState title="Unable to load" description="Connection lost."
    action={<Button onClick={retry}>Retry</Button>} />);
  expect(screen.getByRole("alert")).toHaveTextContent("Connection lost.");
  await userEvent.setup().click(screen.getByRole("button", { name: "Retry" }));
  expect(retry).toHaveBeenCalledOnce();
});
