import { expect, type Page } from "@playwright/test";
import {
  DAYCORE,
  expectPopupStatus,
  launchChrome,
  NIGHTCORE,
  openPlayer,
  openPopup,
  ORIGINAL,
  play,
  PLAYER_URL,
  pressToggleWithoutUserGesture,
  SLOWED,
  speed,
  test,
} from "./extension-fixture";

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

test("answers a shortcut pressed before the settings have loaded", async ({ chrome }) => {
  const page = await chrome.newPage();
  await pressToggleWithoutUserGesture(page);
  await page.goto(PLAYER_URL);
  await play(page);
  await expect.poll(() => speed(page)).toEqual(SLOWED);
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
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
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

test("keeps the effect of each tab independent", async ({ chrome, player, pageErrors }) => {
  const other = await openPlayer(chrome);
  await play(other);

  await player.bringToFront();
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await player.keyboard.press("Alt+KeyS");
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, other, "The effect is off.");
  expect(await speed(other)).toEqual(ORIGINAL);

  await other.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(other)).toEqual(NIGHTCORE);
  await other.keyboard.press("Alt+KeyS");
  await expect.poll(() => speed(other)).toEqual(DAYCORE);
  await expectPopupStatus(popup, player, "The effect is on.");
  expect(await speed(player)).toEqual(NIGHTCORE);

  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
  expect(await speed(other)).toEqual(DAYCORE);
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);
  expect(pageErrors).toEqual([]);
});

test("still switches the effect in a tab left open while the extension reloads", async ({
  chrome,
  player,
  pageErrors,
}) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  const popup = await openPopup(chrome);
  const popupClosed = popup.waitForEvent("close");
  const reloadThatClosesThePopup = popup.evaluate(() => {
    globalThis.chrome.runtime.reload();
  });
  await Promise.allSettled([reloadThatClosesThePopup]);
  await popupClosed;

  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: off");
  expect(await speed(player)).toEqual(ORIGINAL);
  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
  expect(await speed(player)).toEqual(SLOWED);
  expect(pageErrors).toEqual([]);
});

test("shows the page status in the popup", async ({ chrome, player }) => {
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "The effect is off.");

  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
  await expectPopupStatus(popup, player, "The effect is on.");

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
      (settings) => globalThis.chrome.storage.local.set({ settings }),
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
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);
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
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);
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

test("keeps the speed chosen on YouTube when another setting changes", async ({
  chrome,
  player,
}) => {
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await chooseSpeed(player, 1.5);

  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "The effect is on.");
  await popup.getByRole("checkbox", { name: "Keep pitch" }).check();
  await expect.poll(() => speed(player)).toEqual({ rate: 1.5, keepsPitch: true });
});
