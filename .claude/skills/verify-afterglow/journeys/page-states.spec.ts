import type { Page } from "@playwright/test";
import { expect, openPopupOver, test } from "./evidence";
import { expectPopupStatus, ORIGINAL, SLOWED, speed } from "./harness";

function showAd(player: Page, isAd: boolean): Promise<void> {
  return player.evaluate((showing) => {
    document.querySelector("#movie_player")?.classList.toggle("ad-showing", showing);
  }, isAd);
}

test("page-states", async ({ player, pageErrors, prove }) => {
  const popup = await openPopupOver(player, "The effect is off.");
  await popup.getByRole("switch", { name: "Effect" }).click();
  await expect.poll(() => speed(player)).toEqual(SLOWED);

  await showAd(player, true);
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
  await prove("ad-plays-untouched", { player, popup });
  await showAd(player, false);
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await prove("effect-returns-after-ad", { player, popup });

  await player.evaluate(async () => {
    const replacement = document.createElement("video");
    replacement.src = "/another.wav";
    document.querySelector("video")?.replaceWith(replacement);
    await replacement.play();
  });
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await prove("follows-new-video", { player, popup });

  await player.evaluate(() => document.querySelector("video")?.remove());
  await expectPopupStatus(popup, player, "Open a video to use Afterglow.");
  await expect(popup.getByRole("switch", { name: "Effect" })).toBeDisabled();
  await prove("no-video", { player, popup });

  await player.goto("about:blank");
  await expectPopupStatus(
    popup,
    player,
    "Open a YouTube video. If it is already open, reload the page.",
  );
  await prove("not-youtube", { player, popup });
  expect(pageErrors).toEqual([]);
});
