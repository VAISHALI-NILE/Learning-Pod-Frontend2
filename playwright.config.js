import { defineConfig, devices } from "@playwright/test";

// E2E runs against the real API and a real MongoDB.
// BACKEND_DIR points at a checkout of learning-pod-backend; MONGODB_URI at a database.
const API = process.env.E2E_API_URL || "http://127.0.0.1:8000";
const WEB = process.env.E2E_WEB_URL || "http://127.0.0.1:4173";
const backendDir = process.env.BACKEND_DIR || "../learning-pod-backend";

export default defineConfig({
  testDir: "./e2e",
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: WEB,
    trace: process.env.CI ? "retain-on-failure" : "off",
    screenshot: "only-on-failure",
    timezoneId: "Asia/Kolkata",
    locale: "en-US",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1360, height: 900 } }, testIgnore: /mobile\.spec/ },
    { name: "mobile", use: { ...devices["Pixel 7"] }, testMatch: /mobile\.spec/ },
  ],
  webServer: [
    {
      command: "node src/app.js",
      cwd: backendDir,
      url: `${API}/api/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 60_000,
      env: {
        NODE_ENV: "development",
        PORT: "8000",
        MONGODB_URI: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/learning_pod_e2e",
        JWT_SECRET: "e2e-only-secret-not-for-production-0123456789",
        CORS_ORIGINS: WEB,
        APP_URL: WEB,
        AUTH_RATE_LIMIT: "1000",
        WRITE_RATE_LIMIT: "1000",
      },
    },
    {
      command: "npm run build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort",
      url: WEB,
      reuseExistingServer: !process.env.CI,
      timeout: 120_000,
      env: { VITE_API_URL: API },
    },
  ],
});
