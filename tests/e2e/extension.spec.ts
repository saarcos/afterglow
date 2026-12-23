import { chromium, expect, test as base, type Page } from "@playwright/test";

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

const test = base.extend<{ player: Page; pageErrors: string[] }>({
  pageErrors: async ({}, use) => {
    await use([]);
  },
  player: async ({ pageErrors }, use) => {
    const context = await chromium.launchPersistentContext("", {
      channel: "chromium",
      args: ["--disable-extensions-except=dist", "--load-extension=dist"],
    });
    const wav = createToneWav();
    await context.route("https://www.youtube.com/**", (route) =>
      route.request().url().endsWith(".wav")
        ? route.fulfill({ contentType: "audio/wav", body: wav })
        : route.fulfill({ contentType: "text/html", body: PLAYER_PAGE }),
    );
    const page = await context.newPage();
    page.on("pageerror", (error) => pageErrors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error") pageErrors.push(message.text());
    });
    await page.goto("https://www.youtube.com/watch?v=test");
    await page.getByRole("button", { name: "Play" }).click();
    await use(page);
    await context.close();
  },
});

function speed(page: Page): Promise<{ rate: number; keepsPitch: boolean }> {
  return page.evaluate(() => {
    const video = document.querySelector("video");
    return { rate: video?.playbackRate ?? 0, keepsPitch: video?.preservesPitch ?? true };
  });
}

const SLOWED = { rate: 0.85, keepsPitch: false };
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
  expect(await speed(player)).toEqual({ rate: 1.25, keepsPitch: false });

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
