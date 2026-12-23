import { expect } from "@playwright/test";
import {
  expectPopupStatus,
  openPlayer,
  openPopup,
  ORIGINAL,
  play,
  SLOWED,
  speed,
  test,
} from "./extension-fixture";

const TRACES_COUNT_AS_PAGE_CLICKS = { trace: "off" } as const;

test.use(TRACES_COUNT_AS_PAGE_CLICKS);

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
