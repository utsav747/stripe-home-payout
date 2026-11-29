import { defineConfig } from "@playwright/test";
import { CASES } from "./tests/cases";
import { ERROR_SERVERS } from "./tests/e2e/servers";

// One build, started once per data file. Run with: npm run test:e2e
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: true,
  reporter: "list",
  webServer: [...CASES, ...ERROR_SERVERS].map(({ port, file }) => ({
    command: `npx next start --port ${port} --hostname 127.0.0.1`,
    url: `http://127.0.0.1:${port}/`,
    env: { PAYOUT_TRANSACTIONS_FILE: file },
    reuseExistingServer: false,
  })),
});
