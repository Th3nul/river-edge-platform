import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { AccessForm, SessionNotice } from "@/features/access/access-form";
import { allowedPost, devOrigin, parseAction } from "@/features/access/policy";

afterEach(() => { vi.unstubAllGlobals(); });

it("announces the absolute session deadline without extending it", async () => {
  const request = vi.fn().mockResolvedValue({ ok: true, json: async () => ({
    state: "active", remaining: 50_000, absolute: 50_000,
  }) });
  vi.stubGlobal("fetch", request);
  const view = render(<SessionNotice />);
  expect(await screen.findByText(/save your work/i)).toHaveAttribute("role", "status");
  expect(JSON.parse(request.mock.calls[0][1].body)).toEqual({ action: "check" });
  view.unmount();
});

it("rejects missing, foreign and cross-port origins", () => {
  const headers = new Headers({ host: "127.0.0.1:3101", "content-type": "application/json", "x-river-action": "1" });
  expect(allowedPost(headers)).toBe(false);
  headers.set("origin", "http://127.0.0.1:3100");
  expect(allowedPost(headers)).toBe(false);
  headers.set("origin", devOrigin);
  expect(allowedPost(headers)).toBe(true);
  headers.delete("x-river-action");
  expect(allowedPost(headers)).toBe(false);
});

it("preserves leading zeroes and drops client-selected factors", () => {
  expect(parseAction({ action: "verify", code: "001234", factor: "other" }))
    .toEqual({ action: "verify", code: "001234" });
  for (const code of ["12345", "1234567", "12a345", 123456]) {
    expect(parseAction({ action: "verify", code })).toBeNull();
  }
  expect(parseAction({ action: "login", email: "invalid", password: "x" })).toBeNull();
  expect(parseAction({ action: "register" })).toBeNull();
});

it("disables account entry when disconnected", () => {
  render(<AccessForm ready={false} />);
  expect(screen.getByLabelText("Password")).toBeDisabled();
  expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
});

it("requires explicit enrollment and accepts pasted codes without displaying provider errors", async () => {
  const user = userEvent.setup();
  const mock = vi.fn();
  for (const state of ["setup", "challenge", "retry"]) {
    mock.mockResolvedValueOnce({ json: async () => ({ state, message: "private provider error" }) });
  }
  vi.stubGlobal("fetch", mock);
  render(<AccessForm ready />);
  await user.type(screen.getByLabelText("Email address"), "admin@example.invalid");
  await user.type(screen.getByLabelText("Password"), "fixture");
  await user.click(screen.getByRole("button", { name: "Show password" }));
  expect(screen.getByLabelText("Password")).toHaveAttribute("type", "text");
  await user.click(screen.getByRole("button", { name: "Continue" }));
  await user.click(await screen.findByRole("button", { name: "Show setup code" }));
  const code = await screen.findByLabelText("Authenticator code");
  fireEvent.change(code, { target: { value: "012345" } });
  await user.click(screen.getByRole("button", { name: "Verify code" }));
  expect(await screen.findByRole("alert")).not.toHaveTextContent("private provider error");
  expect(code).toHaveValue("");
  expect(JSON.parse(mock.mock.calls[2][1].body)).toEqual({ action: "verify", code: "012345" });
});
