import React from "react";
import { fireEvent, render, screen } from "@testing-library/react-native";
import { Button, Input } from "../src/components/ui/controls";
import CalendarScreen from "../src/app/(workspace)/calendar";
import { WorkspaceBar } from "../src/components/navigation/WorkspaceBar";
import { tabs, actions } from "../src/config/navigation";

jest.mock("expo-font", () => ({ isLoaded: () => false }));
jest.mock("../src/hooks/useToday", () => ({ useToday: () => "2024-01-31" }));
jest.mock("react-native-reanimated", () => ({ View: require("react-native").View }));
jest.mock("lucide-react-native", () => new Proxy({}, { get: () => () => null }));
jest.mock("react-native-safe-area-context", () => ({ SafeAreaView: require("react-native").View }));

test("disabled and busy buttons block submission", async () => {
  const press = jest.fn();
  const view = await render(<Button label="Submit" disabled onPress={press} />);
  const button = () => screen.getByRole("button", { name: "Submit" });
  await fireEvent.press(button());
  await view.rerender(<Button label="Submit" loading onPress={press} />);
  expect(button()).toBeBusy();
  await fireEvent.press(button());
  expect(press).not.toHaveBeenCalled();
  await view.rerender(<Button label="Submit" onPress={press} />);
  await fireEvent.press(button());
  expect(press).toHaveBeenCalledTimes(1);
});

test("input exposes its label and validation error", async () => {
  await render(<Input label="Amount" error="Required" />);
  expect(screen.getByLabelText("Amount. Required")).toBeEnabled();
  expect(screen.getByRole("alert")).toHaveTextContent("Required");
});

test("calendar selects, clamps, navigates and returns to today", async () => {
  await render(<CalendarScreen />);
  const day = (name: string) => screen.getByRole("button", { name });
  await fireEvent.press(day("Next month"));
  expect(day("Thursday, 29 February 2024")).toBeSelected();
  await fireEvent.press(day("Saturday, 10 February 2024"));
  expect(day("Saturday, 10 February 2024")).toBeSelected();
  await fireEvent.press(day("Previous month"));
  expect(day("Wednesday, 10 January 2024")).toBeSelected();
  await fireEvent.press(day("Today"));
  expect(day("Wednesday, 31 January 2024, today")).toBeSelected();
});

test("quick actions open and dismiss without navigating or enabling operations", async () => {
  const navigate = jest.fn();
  const state = { index: 0, routes: tabs.map(({ name }) => ({ name, key: name })) };
  await render(<WorkspaceBar reduced state={state} navigateToTab={navigate}
    emitter={{ emit: () => ({ defaultPrevented: false }) }} insets={{ top: 0, left: 0, right: 0, bottom: 0 }} />);
  expect(screen.getByRole("tab", { name: "Home" })).toBeSelected();
  await fireEvent.press(screen.getByRole("button", { name: "Quick actions" }));
  for (const action of actions) {
    expect(screen.getByLabelText(action + ", unavailable")).toBeDisabled();
    expect(screen.queryByRole("button", { name: action })).toBeNull();
  }
  await fireEvent.press(screen.getByRole("button", { name: "Close Quick actions" }));
  expect(screen.queryByText("Scan receipt")).toBeNull();
  expect(navigate).not.toHaveBeenCalled();
  await fireEvent.press(screen.getByRole("tab", { name: "Calendar" }));
  expect(navigate).toHaveBeenCalledWith("calendar");
});

test("backdrop and accessibility escape dismiss the action sheet", async () => {
  const { ActionSheet } = require("../src/components/ui/ActionSheet");
  const close = jest.fn();
  await render(<ActionSheet title="Quick actions" visible reduced close={close} onDismiss={jest.fn()} />);
  await fireEvent.press(screen.getByTestId("sheet-backdrop", { includeHiddenElements: true }));
  expect(close).toHaveBeenCalledTimes(1);
  await fireEvent(screen.getByRole("button", { name: "Close Quick actions" }), "accessibilityEscape");
  expect(close).toHaveBeenCalledTimes(2);
});

test("read-only inputs expose unavailable editing to assistive technology", async () => {
  await render(<Input label="Reference" readOnly />);
  expect(screen.getByLabelText("Reference")).toBeDisabled();
});
