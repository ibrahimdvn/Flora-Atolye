import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  use: {
    baseURL: "http://localhost:3100",
    launchOptions: process.env.PLAYWRIGHT_CHROME_PATH ? { executablePath: process.env.PLAYWRIGHT_CHROME_PATH } : {}
  },
  webServer: {
    command: "npm run dev -- -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: false,
    env: {
      NEXT_DIST_DIR: ".next-e2e",
      DATABASE_PATH: "./data/e2e-" + process.pid + ".sqlite",
      ADMIN_PASSWORD: "e2e-password-2026",
      SESSION_SECRET: "e2e-session-secret-32-characters-minimum"
    },
    timeout: 120000
  }
});
