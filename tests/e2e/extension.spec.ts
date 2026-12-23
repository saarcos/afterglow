import { expect } from "@playwright/test";
import {
  expectPopupStatus,
  launchChrome,
  NIGHTCORE,
  openPlayer,
  openPopup,
  ORIGINAL,
  play,
  PLAYER_URL,
  SLOWED,
  speed,
  test,
} from "./extension-fixture";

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
  await page.addInitScript(() => {
    document.addEventListener("DOMContentLoaded", () => {
      document.body.dispatchEvent(
        new KeyboardEvent("keydown", { code: "KeyA", altKey: true, bubbles: true }),
      );
    });
  });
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
