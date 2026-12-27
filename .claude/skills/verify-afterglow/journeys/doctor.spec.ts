import { readdir, readFile, stat } from "node:fs/promises";
import { join } from "node:path";
import { expect, openPopupOver, test } from "./evidence";

async function findNewestChange(folder: string): Promise<number> {
  const entries = await readdir(folder, { recursive: true, withFileTypes: true });
  const files = entries.filter((entry) => entry.isFile());
  const times = await Promise.all(
    files.map(async (file) => (await stat(join(file.parentPath, file.name))).mtimeMs),
  );
  return Math.max(...times);
}

test("doctor: dist is newer than the source", async () => {
  const [source, assets, bundle] = await Promise.all([
    findNewestChange("src"),
    findNewestChange("public"),
    stat("dist/content.js"),
  ]);
  expect(bundle.mtimeMs, "dist is stale. Run: npm run build").toBeGreaterThan(
    Math.max(source, assets),
  );
  expect(await readFile("dist/manifest.json", "utf8")).toBe(
    await readFile("public/manifest.json", "utf8"),
  );
});

test("doctor: Chromium loads the extension and the page answers the popup", async ({
  player,
  pageErrors,
}) => {
  await openPopupOver(player, "The effect is off.");
  expect(pageErrors).toEqual([]);
});
