import { expect, type BrowserContext, type Page } from "@playwright/test";
import { BUILT_IN_PRESETS } from "@/core/presets";
import {
  expectPopupStatus,
  NIGHTCORE,
  openPlayer,
  openPopup,
  ORIGINAL,
  play,
  SLOWED,
  speed,
  test,
} from "./extension-fixture";

const SLIDERS = [
  ["Speed", "playbackRate", "ArrowLeft"],
  ["Bass", "gainDb", "ArrowLeft"],
  ["Below", "frequencyHz", "ArrowLeft"],
  ["Saturation", "saturation", "ArrowRight"],
  ["Treble", "cutoffHz", "ArrowLeft"],
  ["Volume", "outputGainDb", "ArrowLeft"],
  ["Reverb", "mix", "ArrowLeft"],
  ["Tail", "tailSeconds", "ArrowLeft"],
  ["Pre-delay", "preDelaySeconds", "ArrowLeft"],
  ["Brightness", "brightnessHz", "ArrowLeft"],
] as const;

async function openPopupOver(chrome: BrowserContext, player: Page): Promise<Page> {
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "The effect is off.");
  return popup;
}

function getSlider(popup: Page, name: string) {
  return popup.getByRole("slider", { name, exact: true });
}

function readSavedSettings(popup: Page): Promise<string> {
  return popup.evaluate(async () => {
    const { settings } = await globalThis.chrome.storage.local.get("settings");
    return JSON.stringify(settings);
  });
}

test("controls only the active tab", async ({ chrome, player, pageErrors }) => {
  const other = await openPlayer(chrome);
  await play(other);
  const popup = await openPopupOver(chrome, player);
  const effectSwitch = popup.getByRole("switch", { name: "Effect" });

  await effectSwitch.click();
  await expect(popup.getByRole("status")).toHaveText("The effect is on.");
  await expect(effectSwitch).toBeChecked();
  expect(await speed(player)).toEqual(SLOWED);

  await expectPopupStatus(popup, other, "The effect is off.");
  expect(await speed(other)).toEqual(ORIGINAL);
  await effectSwitch.click();
  await popup.getByRole("button", { name: "Nightcore" }).click();
  await expect.poll(() => speed(other)).toEqual(NIGHTCORE);

  await expectPopupStatus(popup, player, "The effect is on.");
  await expect(popup.getByRole("button", { name: "Slowed + reverb" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(await speed(player)).toEqual(SLOWED);

  await effectSwitch.click();
  await expect(popup.getByRole("status")).toHaveText("The effect is off.");
  await expect(effectSwitch).not.toBeChecked();
  expect(await speed(player)).toEqual(ORIGINAL);
  expect(await speed(other)).toEqual(NIGHTCORE);
  expect(pageErrors).toEqual([]);
});

test("applies every preset while the video plays", async ({ chrome, player, pageErrors }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.getByRole("switch", { name: "Effect" }).click();
  for (const { name, settings } of Object.values(BUILT_IN_PRESETS)) {
    const button = popup.getByRole("button", { name });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() => speed(player))
      .toEqual({ rate: settings.playbackRate, keepsPitch: settings.keepPitch });
  }
  expect(pageErrors).toEqual([]);
});

for (const [name, field, key] of SLIDERS) {
  test(`saves the control ${name} as it moves`, async ({ chrome, player }) => {
    const popup = await openPopupOver(chrome, player);
    await popup.getByRole("button", { name: "Slowed + reverb" }).click();
    const slider = getSlider(popup, name);
    const textBefore = await slider.getAttribute("aria-valuetext");
    const saved = async () =>
      new RegExp(`"${field}":([^,}]+)`).exec(await readSavedSettings(popup))?.[1];
    const savedBefore = await saved();

    await slider.press(key);
    await expect(slider).not.toHaveAttribute("aria-valuetext", textBefore ?? "");
    await expect.poll(saved).not.toBe(savedBefore);
    await expect(popup.locator("[aria-pressed=true]")).toHaveCount(0);

    const textAfter = await slider.getAttribute("aria-valuetext");
    await expectPopupStatus(popup, player, "The effect is off.");
    await expect(slider).toHaveAttribute("aria-valuetext", textAfter ?? "");
  });
}

test("returns a control to its neutral value with a double click", async ({ chrome, player }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.getByRole("button", { name: "Slowed + reverb" }).click();
  await getSlider(popup, "Bass").dblclick();
  await expect(getSlider(popup, "Bass")).toHaveAttribute("aria-valuetext", "0 dB");
  await expect.poll(() => readSavedSettings(popup)).toContain('"gainDb":0');
});

test("explains the control under the pointer while the effect is on", async ({
  chrome,
  player,
}) => {
  const popup = await openPopupOver(chrome, player);
  await getSlider(popup, "Tail").hover();
  await expect(popup.getByText("Effect off: you hear the original song.")).toBeVisible();

  await popup.getByRole("switch", { name: "Effect" }).click();
  await getSlider(popup, "Speed").hover();
  await expect(popup.getByText("the sun climbs as the song gets faster")).toBeVisible();
  await getSlider(popup, "Volume").focus();
  await expect(popup.getByText("how loud everything comes out")).toBeVisible();
});

test("fits in the height that Chrome gives a popup", async ({ chrome, player }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.evaluate(async (settings) => {
    const customPresets = Array.from({ length: 12 }, (_, index) => ({
      name: `A preset with a very long name ${index}`,
      settings: { ...settings, playbackRate: 0.6 + index / 100 },
    }));
    await globalThis.chrome.storage.local.set({ customPresets });
  }, BUILT_IN_PRESETS.slowedReverb.settings);
  await expectPopupStatus(popup, player, "The effect is off.");

  const size = await popup.evaluate(() => ({
    width: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    height: document.body.offsetHeight,
  }));
  expect(size.width).toBe(0);
  expect(size.height).toBeLessThanOrEqual(600);
});

test("changes the speed and the pitch of the playing video", async ({ chrome, player }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.getByRole("switch", { name: "Effect" }).click();
  await popup.getByRole("button", { name: "Nightcore" }).click();
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);

  for (let step = 0; step < 10; step += 1) {
    await getSlider(popup, "Speed").press("ArrowRight");
  }
  await popup.getByRole("checkbox", { name: "Keep pitch" }).check();
  await expect.poll(() => speed(player)).toEqual({ rate: 1.35, keepsPitch: true });
});

test("disables the controls that cannot be heard", async ({ chrome, player }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.getByRole("button", { name: "Original" }).click();
  await expect(getSlider(popup, "Below")).toBeDisabled();
  await expect(getSlider(popup, "Tail")).toBeDisabled();

  await getSlider(popup, "Bass").press("ArrowRight");
  await getSlider(popup, "Reverb").press("ArrowRight");
  await expect(getSlider(popup, "Below")).toBeEnabled();
  await expect(getSlider(popup, "Tail")).toBeEnabled();
});

test("keeps the settings available without a video", async ({ chrome, player }) => {
  await player.evaluate(() => document.querySelector("video")?.remove());
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "Open a video to use Afterglow.");
  await expect(popup.getByRole("switch", { name: "Effect" })).toBeDisabled();
  await popup.getByRole("button", { name: "Nightcore" }).click();
  await expect.poll(() => readSavedSettings(popup)).toContain('"playbackRate":1.25');
});
