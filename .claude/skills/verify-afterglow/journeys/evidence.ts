import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Page } from "@playwright/test";
import { expect, expectPopupStatus, openPopup, speed, test as base } from "./harness";

export interface Views {
  readonly player: Page;
  readonly popup?: Page;
}

type Prove = (step: string, views: Views) => Promise<void>;

const POPUP_SIZE = { width: 360, height: 600 };

export async function openPopupOver(player: Page, status: string): Promise<Page> {
  const popup = await openPopup(player.context());
  await popup.setViewportSize(POPUP_SIZE);
  await expectPopupStatus(popup, player, status);
  return popup;
}

export function readStorage(popup: Page): Promise<Record<string, unknown>> {
  return popup.evaluate(() => globalThis.chrome.storage.local.get());
}

export const test = base.extend<{ prove: Prove }>({
  prove: async ({}, use, testInfo) => {
    const root = process.env["VERIFY_EVIDENCE"];
    if (!root) throw new Error("Run the journeys with the verify-afterglow config.");
    const folder = join(root, testInfo.title.replace(/[^a-z0-9-]+/gi, "-"));
    await mkdir(folder, { recursive: true });
    let count = 0;

    await use(async (step, { player, popup }) => {
      count += 1;
      const file = join(folder, `${String(count).padStart(2, "0")}-${step}`);
      const state = {
        capturedAt: new Date().toISOString(),
        video: await speed(player),
        storage: popup ? await readStorage(popup) : "not read: no popup in this step",
      };
      await writeFile(`${file}.state.json`, JSON.stringify(state, null, 2));
      await player.screenshot({ path: `${file}.player.png` });
      if (popup) {
        await popup.screenshot({ path: `${file}.popup.png` });
        await writeFile(`${file}.popup.aria.txt`, await popup.locator("main").ariaSnapshot());
      }
    });
  },
});

export { expect };
