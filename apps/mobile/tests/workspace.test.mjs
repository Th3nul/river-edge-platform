import assert from "node:assert/strict";
import test from "node:test";
import { colomboDay, label, monthGrid, shiftMonth } from "../src/lib/calendar.ts";
import { formatLkr } from "../src/lib/currency.ts";
import { actions, management, tabs } from "../src/config/navigation.ts";

test("Colombo rolls over at 18:30 UTC even across years", () => {
  assert.equal(colomboDay(new Date("2025-12-31T18:29:59Z")), "2025-12-31");
  assert.equal(colomboDay(new Date("2025-12-31T18:30:00Z")), "2026-01-01");
  assert.equal(label("2026-01-01"), "Thursday, 1 January 2026");
});

test("adjacent months cross year boundaries", () => {
  assert.equal(shiftMonth("2025-12-31", 1), "2026-01-31");
  assert.equal(shiftMonth("2026-01-01", -1), "2025-12-01");
});

test("shorter months clamp to their last day", () => {
  assert.equal(shiftMonth("2024-03-31", -1), "2024-02-29");
  assert.equal(shiftMonth("2100-01-31", 1), "2100-02-28");
  assert.equal(shiftMonth("2000-01-31", 1), "2000-02-29");
});

test("Monday grid spans complete weeks with blank padding", () => {
  const grid = monthGrid("2024-02-20");
  assert.deepEqual(grid.slice(0, 4), [null, null, null, "2024-02-01"]);
  assert.equal(grid.filter(Boolean).length, 29);
  assert.equal(grid[31], "2024-02-29");
  assert.equal(grid.length, 35);
  assert.equal(monthGrid("2021-02-01").length, 28);
  assert.equal(monthGrid("2025-03-01").length, 42);
});

test("LKR preserves exact digits, grouping and two decimals", () => {
  assert.equal(formatLkr("9007199254740993.07"), "LKR 9,007,199,254,740,993.07");
  assert.equal(formatLkr("-10.5"), "-LKR 10.50");
  assert.equal(formatLkr("0"), "LKR 0.00");
  for (const value of ["", "1.234", "1e3", "NaN"]) assert.throws(() => formatLkr(value), RangeError);
});

test("only the four implemented screens have routes", () => {
  assert.deepEqual(tabs.map(tab => tab.name), ["index", "calendar", "finance", "more"]);
  assert.deepEqual(actions, ["New reservation", "Record payment", "Add expense", "Scan receipt", "Record income"]);
  assert.equal(new Set(Object.values(management).flat()).size, 17);
});
