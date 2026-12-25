import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test.use({ baseURL: "http://127.0.0.1:3102" });

const sizes = [
  [375, 812], [390, 844], [768, 1024], [1024, 768],
  [1440, 900], [1920, 1080], [1024, 420],
];

test.beforeEach(async ({ page }) => {
  const problems: string[] = [];
  page.on("console", message => {
    if (message.type() === "error") problems.push(message.text());
  });
  page.on("pageerror", error => problems.push(error.message));
  page.on("request", request => {
    const url = new URL(request.url());
    if (url.protocol.startsWith("http") && url.hostname !== "127.0.0.1") {
      problems.push("External request to " + url.hostname);
    }
  });
  page.on("response", response => {
    if (response.status() >= 400) problems.push("HTTP " + response.status() + " " + new URL(response.url()).pathname);
  });
  page.on("crash", () => problems.push("Page crashed"));
  errors.set(page, problems);
});

const errors = new WeakMap<Page, string[]>();
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

async function open(page: Page, width = 1440, height = 900) {
  await page.setViewportSize({ width, height });
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("Administration | River Edge Bungalow");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.locator("header .numeric")).toContainText(/\d{4}/);
  await page.evaluate(() => document.fonts.ready.then(() => true));
}

async function checkWidth(page: Page) {
  const fits = await page.evaluate(() => {
    const root = document.documentElement;
    return root.scrollWidth <= root.clientWidth &&
      Array.from(document.querySelectorAll("nav, .nav-row, dialog[open]")).every(
        item => item.scrollWidth <= item.clientWidth + 1,
      );
  });
  expect(fits).toBe(true);
}

for (const [width, height] of sizes) {
  test(`dashboard at ${width}x${height}`, async ({ page }) => {
    await open(page, width, height);
    if (width < 768) {
      await page.getByRole("button", { name: "Open navigation" }).click();
    } else {
      await expect(page.getByRole("complementary")).toHaveCSS("width", width < 1024 ? "76px" : "260px");
    }
    const navigation = page.getByRole("navigation");
    await expect(navigation.getByRole("link")).toHaveCount(1);
    const current = navigation.getByRole("link", { name: "Dashboard" });
    await expect(current).toHaveAttribute("aria-current", "page");
    await expect(current).toHaveAttribute("href", "/");
    await navigation.getByRole("button", { name: "Reports & Analytics" }).click();
    await expect(navigation.getByText("Reports", { exact: true })).toBeVisible();
    if (width >= 768) await expect(page.getByRole("complementary")).toHaveCSS("width", "260px");
    await checkWidth(page);
    await navigation.getByRole("button", { name: "Administration" }).click();
    const last = navigation.getByText("Settings", { exact: true });
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 0.95 });
    const legend = page.getByText("Planned features", { exact: true }).filter({ visible: true });
    expect((await last.boundingBox())!.y + (await last.boundingBox())!.height)
      .toBeLessThanOrEqual((await legend.boundingBox())!.y);
    await current.click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page).toHaveURL("/");
  });
}

test("desktop preference survives reload and tablet adjustments", async ({ page }) => {
  await open(page);
  const fonts = await page.evaluate(() => Array.from(document.fonts)
    .filter(font => font.status === "loaded").map(font => font.family));
  expect(fonts.join(" ")).toContain("GeistSans");
  expect(fonts.join(" ")).toContain("GeistMono");
  const sidebar = page.getByRole("complementary");
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await expect(sidebar).toHaveCSS("width", "76px");
  await page.reload();
  await expect(page.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
  await expect(sidebar).toHaveCSS("width", "76px");
  await sidebar.getByRole("link").focus();
  await expect(page.getByRole("tooltip")).toHaveText("Dashboard");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await page.setViewportSize({ width: 768, height: 960 });
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await expect(sidebar).toHaveCSS("width", "260px");
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(sidebar).toHaveCSS("width", "76px");
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await page.reload();
  await expect(sidebar).toHaveCSS("width", "260px");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("keyboard drawer contains focus, locks scroll and restores focus on dismissal", async ({ page }) => {
  await open(page, 375, 640);
  const trigger = page.getByRole("button", { name: "Open navigation" });
  const dialog = page.getByRole("dialog");
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(dialog.getByRole("button", { name: "Close navigation" })).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("overflow", "hidden");
  await page.keyboard.press("Shift+Tab");
  await expect(dialog.getByRole("button", { name: "Administration" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Close navigation" })).toBeFocused();
  for (let step = 0; step < 9; step++) {
    await page.keyboard.press("Tab");
    expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await trigger.click();
  await dialog.getByRole("button", { name: "Close navigation" }).click();
  await expect(trigger).toBeFocused();
  await trigger.click();
  await expect(dialog).toBeVisible();
  await page.mouse.click(370, 200);
  await expect(trigger).toBeFocused();
  await expect(page.locator("html")).not.toHaveCSS("overflow", "hidden");
});

test("small screen, enlarged text and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await open(page, 320, 420);
  await page.addStyleTag({ content: "html { font-size: 200% }" });
  await page.getByRole("button", { name: "Open navigation" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toHaveCSS("transition-duration", "0s");
  await dialog.getByRole("button", { name: "Reports & Analytics" }).click();
  await checkWidth(page);
  await dialog.getByRole("button", { name: "Close navigation" }).click();
  await checkWidth(page);
});

for (const state of ["expanded", "collapsed", "mobile", "drawer"]) {
  test(`accessibility: ${state}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await open(page, ["drawer", "mobile"].includes(state) ? 390 : 1440);
    if (state === "collapsed") await page.getByRole("button", { name: "Collapse sidebar" }).click();
    if (state === "drawer") {
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page.getByRole("button", { name: "Operations" }).click();
    }
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => [id, nodes.map(node => node.target)])).toEqual([]);
  });
}
