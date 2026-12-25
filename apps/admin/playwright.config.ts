import { defineConfig } from "@playwright/test";

const baseURL = "http://127.0.0.1:3101";

export default defineConfig({
  testDir: "./e2e",
  workers: 2,
  reporter: "list",
  use: { baseURL, screenshot: "only-on-failure", trace: "retain-on-failure" },
  webServer: [{
    command: "pnpm run start",
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  }, {
    command: "pnpm exec next build e2e/shell && pnpm exec next start e2e/shell --hostname 127.0.0.1 --port 3102",
    url: "http://127.0.0.1:3102",
    reuseExistingServer: false,
    timeout: 240_000,
  }],
  projects: [
    {
      name: "chromium",
      use: { browserName: "chromium", channel: process.env.PW_CHROME_CHANNEL },
    },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
});
