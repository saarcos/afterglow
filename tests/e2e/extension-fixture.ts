import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { chromium, expect, test as base, type BrowserContext, type Page } from "@playwright/test";

const SAMPLE_RATE = 8000;
const SECONDS = 20;

export function createToneWav(): Buffer {
  const data = Buffer.alloc(SAMPLE_RATE * SECONDS * 2);
  for (let index = 0; index < SAMPLE_RATE * SECONDS; index += 1) {
    const sample = Math.sin((2 * Math.PI * 220 * index) / SAMPLE_RATE) * 8000;
    data.writeInt16LE(Math.round(sample), index * 2);
  }
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  return Buffer.concat([header, data]);
}

export const PLAYER_PAGE = `<!doctype html>
<input aria-label="Search">
<button>Play</button>
<div id="movie_player" class="html5-video-player">
  <video src="/tone.wav"></video>
  <a class="ytp-title-link" href="/watch?v=first">Title</a>
  <div class="ytp-time-display"></div>
</div>
<script>
  document.querySelector("button").onclick = () => document.querySelector("video").play();
</script>`;

export const PLAYER_URL = "https://www.youtube.com/watch?v=test";
const EXTENSION_PATH = resolve("dist");
const PATH_ENCODING = process.platform === "win32" ? "utf16le" : "utf8";
const EXTENSION_ID = createHash("sha256")
  .update(EXTENSION_PATH, PATH_ENCODING)
  .digest("hex")
  .slice(0, 32)
  .replace(/./g, (digit) => String.fromCharCode(97 + parseInt(digit, 16)));

export async function launchChrome(profile: string): Promise<BrowserContext> {
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    args: [
      `--disable-extensions-except=${EXTENSION_PATH}`,
      `--load-extension=${EXTENSION_PATH}`,
    ],
  });
  const wav = createToneWav();
  await context.route("https://www.youtube.com/**", (route) =>
    route.request().url().endsWith(".wav")
      ? route.fulfill({ contentType: "audio/wav", body: wav })
      : route.fulfill({ contentType: "text/html", body: PLAYER_PAGE }),
  );
  return context;
}

export async function openPlayer(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto(PLAYER_URL);
  return page;
}

export async function play(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Play" }).click();
}

export async function pressToggleWithoutUserGesture(page: Page): Promise<void> {
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { code: "KeyA", altKey: true, bubbles: true }),
      );
    });
  });
}

export async function openPopup(context: BrowserContext): Promise<Page> {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${EXTENSION_ID}/popup.html`);
  return popup;
}

export async function expectPopupStatus(popup: Page, activePage: Page, text: string): Promise<void> {
  await activePage.bringToFront();
  await popup.reload();
  await expect(popup.getByRole("status")).toHaveText(text);
}

export const test = base.extend<{ chrome: BrowserContext; player: Page; pageErrors: string[] }>({
  pageErrors: async ({}, use) => {
    await use([]);
  },
  chrome: async ({ pageErrors }, use) => {
    const context = await launchChrome("");
    context.on("weberror", (error) => pageErrors.push(error.error().message));
    context.on("console", (message) => {
      if (["error", "warning"].includes(message.type())) pageErrors.push(message.text());
    });
    await use(context);
    await context.close();
  },
  player: async ({ chrome }, use) => {
    const page = await openPlayer(chrome);
    await play(page);
    await use(page);
  },
});

export function speed(page: Page): Promise<{ rate: number; keepsPitch: boolean }> {
  return page.evaluate(() => {
    const video = document.querySelector("video");
    return { rate: video?.playbackRate ?? 0, keepsPitch: video?.preservesPitch ?? true };
  });
}

export const SLOWED = { rate: 0.85, keepsPitch: false };
export const NIGHTCORE = { rate: 1.25, keepsPitch: false };
export const DAYCORE = { rate: 0.8, keepsPitch: false };
export const ORIGINAL = { rate: 1, keepsPitch: true };
