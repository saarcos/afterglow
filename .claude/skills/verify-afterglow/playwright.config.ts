import { resolve } from "node:path";
import { defineConfig } from "@playwright/test";

const run = (process.env["VERIFY_RUN"] ??= new Date().toISOString().replace(/[:.]/g, "-"));
const runFolder = resolve(".verify", run);
process.env["VERIFY_EVIDENCE"] = resolve(runFolder, "evidence");

export default defineConfig({
  testDir: "journeys",
  outputDir: resolve(runFolder, "failures"),
  preserveOutput: "failures-only",
  timeout: 45_000,
  workers: 3,
  fullyParallel: true,
  forbidOnly: true,
  reporter: [["list"], ["json", { outputFile: resolve(runFolder, "report.json") }]],
  use: { trace: "retain-on-failure" },
  projects: [
    { name: "doctor", testMatch: "doctor.spec.ts" },
    { name: "journeys", testIgnore: "doctor.spec.ts", dependencies: ["doctor"] },
  ],
});
