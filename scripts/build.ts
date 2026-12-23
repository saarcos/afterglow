import { cp, rm } from "node:fs/promises";
import { context } from "esbuild";

const OUTPUT = "dist";

await rm(OUTPUT, { recursive: true, force: true });
await cp("public", OUTPUT, { recursive: true });

const bundle = await context({
  entryPoints: { content: "src/entrypoints/content.ts", popup: "src/entrypoints/popup.ts" },
  outdir: OUTPUT,
  bundle: true,
  format: "iife",
  target: "chrome120",
  logLevel: "info",
});

if (process.argv.includes("--watch")) {
  await bundle.watch();
} else {
  await bundle.rebuild();
  await bundle.dispose();
}
