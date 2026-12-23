import { chromium, expect, test as base, type Page } from "@playwright/test";
import { createToneWav, PLAYER_PAGE } from "./player-page";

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

function playSource(page: Page, source: { videoId: string; isAd?: boolean; isLive?: boolean }) {
  return page.evaluate(async ({ videoId, isAd = false, isLive = false }) => {
    const player = document.querySelector("#movie_player");
    const video = player?.querySelector("video");
    if (!player || !video) return;
    player.classList.toggle("ad-showing", isAd);
    player.querySelector(".ytp-title-link")?.setAttribute("href", `/watch?v=${videoId}`);
    player.querySelector(".ytp-time-display")?.classList.toggle("ytp-live", isLive);
    video.src = `/${videoId}.wav`;
    await video.play();
  }, source);
}

function chooseSpeed(page: Page, rate: number): Promise<void> {
  return page.evaluate(async (playbackRate) => {
    const video = document.querySelector("video");
    if (!video) return;
    const changed = new Promise((resolve) => {
      video.addEventListener("ratechange", resolve, { once: true });
    });
    video.playbackRate = playbackRate;
    await changed;
  }, rate);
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

test("plays ads at normal speed and returns to the effect", async ({ player, pageErrors }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await playSource(player, { videoId: "ad", isAd: true });
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);

  await playSource(player, { videoId: "first" });
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  expect(pageErrors).toEqual([]);
});

test("restores the original speed when turned off during an ad", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await playSource(player, { videoId: "ad", isAd: true });
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);

  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: off");
  await player.evaluate(() => {
    const video = document.querySelector("video");
    if (video) video.defaultPlaybackRate = 0.85;
  });
  await playSource(player, { videoId: "first" });
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
});

test("keeps the speed chosen on YouTube for that video only", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await chooseSpeed(player, 1.5);
  expect(await speed(player)).toEqual({ rate: 1.5, keepsPitch: false });

  await playSource(player, { videoId: "ad", isAd: true });
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
  await playSource(player, { videoId: "first" });
  await expect.poll(() => speed(player)).toEqual({ rate: 1.5, keepsPitch: false });

  await playSource(player, { videoId: "second" });
  await expect.poll(() => speed(player)).toEqual(SLOWED);
});

test("returns to the preset speed when the preset changes", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await chooseSpeed(player, 1.5);
  await player.keyboard.press("Alt+KeyS");
  await expect.poll(() => speed(player)).toEqual({ rate: 1.25, keepsPitch: false });
});

test("keeps the speed chosen on YouTube after turning off", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await chooseSpeed(player, 1.5);
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual({ rate: 1.5, keepsPitch: true });
});

test("forgets a temporary speed when YouTube returns to the preset one", async ({ player }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await chooseSpeed(player, 2);
  await chooseSpeed(player, SLOWED.rate);
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
});

test("plays live streams at normal speed unless another is chosen", async ({ player }) => {
  const live = { rate: 1, keepsPitch: false };
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await playSource(player, { videoId: "stream", isLive: true });
  await expect.poll(() => speed(player)).toEqual(live);
  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Nightcore");
  expect(await speed(player)).toEqual(live);

  await chooseSpeed(player, 1.5);
  expect(await speed(player)).toEqual({ rate: 1.5, keepsPitch: false });
  await playSource(player, { videoId: "second" });
  await expect.poll(() => speed(player)).toEqual({ rate: 1.25, keepsPitch: false });
});

test("keeps working in the miniplayer", async ({ player, pageErrors }) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await player.evaluate(async () => {
    history.pushState(null, "", "/");
    const miniplayer = document.createElement("ytd-miniplayer");
    document.body.append(miniplayer);
    const moved = document.querySelector("#movie_player");
    if (moved) miniplayer.append(moved);
    await document.querySelector("video")?.play();
  });
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await playSource(player, { videoId: "second" });
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
  expect(pageErrors).toEqual([]);
});
