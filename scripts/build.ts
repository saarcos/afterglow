import { cp, rm } from "node:fs/promises";
import { context } from "esbuild";

const OUTPUT = "dist";
const watching = process.argv.includes("--watch");

await rm(OUTPUT, { recursive: true, force: true });
await cp("public", OUTPUT, { recursive: true });

const bundle = await context({
  entryPoints: { content: "src/entrypoints/content.ts", popup: "src/entrypoints/popup.tsx" },
  outdir: OUTPUT,
  bundle: true,
  format: "iife",
  target: "chrome120",
  minify: !watching,
  define: { "process.env.NODE_ENV": JSON.stringify(watching ? "development" : "production") },
  logLevel: "info",
});

if (watching) {
  await bundle.watch();
} else {
  await bundle.rebuild();
  await bundle.dispose();
}
