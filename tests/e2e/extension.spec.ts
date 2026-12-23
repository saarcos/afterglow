import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { chromium, expect, test as base, type BrowserContext, type Page } from "@playwright/test";

const SAMPLE_RATE = 8000;
const SECONDS = 20;

function createToneWav(): Buffer {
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

const PLAYER_PAGE = `<!doctype html>
<input aria-label="Search">
<button>Play</button>
<div id="movie_player"><video src="/tone.wav"></video></div>
<script>
  document.querySelector("button").onclick = () => document.querySelector("video").play();
</script>`;

const PLAYER_URL = "https://www.youtube.com/watch?v=test";
const EXTENSION_ID = createHash("sha256")
  .update(resolve("dist"))
  .digest("hex")
  .slice(0, 32)
  .replace(/./g, (digit) => String.fromCharCode(97 + parseInt(digit, 16)));

async function launchChrome(profile: string): Promise<BrowserContext> {
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    args: ["--disable-extensions-except=dist", "--load-extension=dist"],
  });
  const wav = createToneWav();
  await context.route("https://www.youtube.com/**", (route) =>
    route.request().url().endsWith(".wav")
      ? route.fulfill({ contentType: "audio/wav", body: wav })
      : route.fulfill({ contentType: "text/html", body: PLAYER_PAGE }),
  );
  return context;
}

async function openPlayer(context: BrowserContext): Promise<Page> {
  const page = await context.newPage();
  await page.goto(PLAYER_URL);
  return page;
}

async function play(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Play" }).click();
}

async function openPopup(context: BrowserContext): Promise<Page> {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${EXTENSION_ID}/popup.html`);
  return popup;
}

async function expectPopupStatus(popup: Page, activePage: Page, text: string): Promise<void> {
  await activePage.bringToFront();
  await popup.reload();
  await expect(popup.getByRole("status")).toHaveText(text);
}

const test = base.extend<{ chrome: BrowserContext; player: Page; pageErrors: string[] }>({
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

function speed(page: Page): Promise<{ rate: number; keepsPitch: boolean }> {
  return page.evaluate(() => {
    const video = document.querySelector("video");
    return { rate: video?.playbackRate ?? 0, keepsPitch: video?.preservesPitch ?? true };
  });
}

const SLOWED = { rate: 0.85, keepsPitch: false };
const NIGHTCORE = { rate: 1.25, keepsPitch: false };
const ORIGINAL = { rate: 1, keepsPitch: true };

test("toggles the effect and keeps the video playing", async ({ player, pageErrors }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
  expect(await speed(player)).toEqual(SLOWED);

  const position = () => player.evaluate(() => document.querySelector("video")?.currentTime ?? 0);
  const before = await position();
  await expect.poll(position).toBeGreaterThan(before + 0.5);

  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: off");
  expect(await speed(player)).toEqual(ORIGINAL);
  expect(pageErrors).toEqual([]);
});

test("changes preset while the video plays", async ({ player, pageErrors }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Nightcore");
  expect(await speed(player)).toEqual(NIGHTCORE);

  await player.keyboard.press("Alt+KeyA");
  expect(await speed(player)).toEqual(ORIGINAL);
  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Daycore (off)");
  expect(await speed(player)).toEqual(ORIGINAL);
  expect(pageErrors).toEqual([]);
});

test("ignores the shortcut while typing", async ({ player }) => {
  await player.getByRole("textbox", { name: "Search" }).focus();
  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveCount(0);
  expect(await speed(player)).toEqual(ORIGINAL);
});

test("restores the speed when the player resets it", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await player.evaluate(async () => {
    const video = document.querySelector("video");
    if (!video) return;
    video.src = "/another.wav";
    video.playbackRate = 1;
    await video.play();
  });
  await expect.poll(() => speed(player)).toEqual(SLOWED);
});

test("follows a replaced video element", async ({ player, pageErrors }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await player.evaluate(async () => {
    const replacement = document.createElement("video");
    replacement.src = "/another.wav";
    document.querySelector("video")?.replaceWith(replacement);
    await replacement.play();
  });
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  expect(pageErrors).toEqual([]);
});

test("starts off with the last settings after a reload", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Nightcore");

  await player.reload();
  await play(player);
  expect(await speed(player)).toEqual(ORIGINAL);
  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
  expect(await speed(player)).toEqual(NIGHTCORE);
});

test("keeps the settings after restarting Chrome", async ({}, testInfo) => {
  const profile = testInfo.outputPath("profile");
  const before = await launchChrome(profile);
  const player = await openPlayer(before);
  await play(player);
  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Nightcore (off)");
  await before.close();

  const after = await launchChrome(profile);
  const reopened = await openPlayer(after);
  await play(reopened);
  await reopened.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(reopened)).toEqual(NIGHTCORE);
  await after.close();
});

test("shares the settings and the switch with other open tabs", async ({
  chrome,
  player,
  pageErrors,
}) => {
  const other = await openPlayer(chrome);
  await play(other);

  await player.bringToFront();
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(other)).toEqual(SLOWED);
  await player.keyboard.press("Alt+KeyS");
  await expect.poll(() => speed(other)).toEqual(NIGHTCORE);

  await other.bringToFront();
  await other.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
  expect(pageErrors).toEqual([]);
});

test("turns on the other tabs again after every page has reloaded", async ({ chrome, player }) => {
  const other = await openPlayer(chrome);
  await play(other);
  await other.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await player.reload();
  await other.reload();
  await play(player);
  await play(other);
  expect(await speed(player)).toEqual(ORIGINAL);
  await other.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
});

test("waits for a click on the page before processing the audio", async ({
  chrome,
  player,
  pageErrors,
}) => {
  const untouched = await openPlayer(chrome);
  const popup = await openPopup(chrome);
  await player.bringToFront();
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await expectPopupStatus(
    popup,
    untouched,
    "Click anywhere on the page to start the effect.",
  );
  expect(await speed(untouched)).toEqual(ORIGINAL);
  await play(untouched);
  await expect.poll(() => speed(untouched)).toEqual(SLOWED);
  expect(pageErrors).toEqual([]);
});

test("shows the page status in the popup", async ({ chrome, player }) => {
  const popup = await openPopup(chrome);
  await expectPopupStatus(
    popup,
    player,
    "The effect is off. Press Alt+A on the page to turn it on.",
  );

  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
  await expectPopupStatus(
    popup,
    player,
    "The effect is on. Press Alt+A on the page to turn it off.",
  );

  await player.evaluate(() => document.querySelector("video")?.remove());
  await expectPopupStatus(popup, player, "Open a video to use Afterglow.");

  await player.goto("about:blank");
  await expectPopupStatus(
    popup,
    player,
    "Open a YouTube video. If it is already open, reload the page.",
  );
});

test("reports a video that another audio graph already uses", async ({ chrome, player }) => {
  await player.evaluate(() => {
    const video = document.querySelector("video");
    if (video) new AudioContext().createMediaElementSource(video);
  });
  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow could not process this video");
  expect(await speed(player)).toEqual(ORIGINAL);
  await expectPopupStatus(
    await openPopup(chrome),
    player,
    "Afterglow could not process this video.",
  );
});

for (const damaged of ["broken", 7, null, { playbackRate: "fast", reverb: [] }]) {
  test(`works with damaged settings ${JSON.stringify(damaged)}`, async ({
    chrome,
    player,
    pageErrors,
  }) => {
    const popup = await openPopup(chrome);
    await popup.evaluate(
      (settings) => globalThis.chrome.storage.local.set({ settings, lastSwitch: "broken" }),
      damaged,
    );
    await player.bringToFront();
    await player.reload();
    await play(player);
    await player.keyboard.press("Alt+KeyA");
    await expect(player.getByRole("status")).toHaveText("Afterglow: on");
    expect(await speed(player)).toEqual({ rate: 1, keepsPitch: false });
    expect(pageErrors).toEqual([]);
  });
}
