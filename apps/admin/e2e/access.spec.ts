import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

for (const width of [320, 390, 768, 1440]) {
  test("protected workspace redirects at " + width, async ({ page, context }) => {
    await context.addCookies([{ name: "river-dev-admin", value: "invalid", url: "http://127.0.0.1:3101" }]);
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/");
    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toHaveCount(0);
    await expect(page.getByLabel("Email address")).toBeDisabled();
    await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(v => v.id)).toEqual([]);
  });
}

test("denies cross-origin actions without calling the identity provider", async ({ request }) => {
  const response = await request.post("/session", {
    headers: { Origin: "https://other.invalid", "X-River-Action": "1" }, data: { action: "logout" },
  });
  expect(response.status()).toBe(403);
  expect(response.headers()["cache-control"]).toContain("no-store");
  expect(response.headers()["set-cookie"]).toBeUndefined();
});
