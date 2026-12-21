import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: "http://127.0.0.1:3010",
    viewport: { width: 1440, height: 1050 },
    trace: "retain-on-failure",
  },
  webServer: [
    {
      command: ".venv/bin/python -m scripts.e2e_server",
      cwd: "..",
      url: "http://127.0.0.1:8010/api/health",
      timeout: 30000,
      reuseExistingServer: false,
    },
    {
      command: "npm run dev -- --port 3010",
      env: {
        BACKEND_URL: "http://127.0.0.1:8010",
        SOLVEMELD_NEXT_DIST: ".next-e2e",
      },
      url: "http://127.0.0.1:3010",
      timeout: 60000,
      reuseExistingServer: false,
    },
  ],
});
