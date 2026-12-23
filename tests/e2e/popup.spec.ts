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
  ["Speed", "Speed", "playbackRate"],
  ["Bass", "Boost", "gainDb"],
  ["Bass", "Below", "frequencyHz"],
  ["Reverb", "Mix", "mix"],
  ["Reverb", "Tail", "tailSeconds"],
  ["Reverb", "Pre-delay", "preDelaySeconds"],
  ["Reverb", "Brightness", "brightnessHz"],
  ["Output", "Treble cutoff", "cutoffHz"],
  ["Output", "Volume", "outputGainDb"],
] as const;

async function openPopupOver(chrome: BrowserContext, player: Page): Promise<Page> {
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "The effect is off.");
  return popup;
}

function getSlider(popup: Page, group: string, name: string) {
  return popup.getByRole("group", { name: group }).getByRole("slider", { name });
}

function readSavedSettings(popup: Page): Promise<string> {
  return popup.evaluate(async () => {
    const { settings } = await globalThis.chrome.storage.local.get("settings");
    return JSON.stringify(settings);
  });
}

test("turns the effect on and off in every tab", async ({ chrome, player, pageErrors }) => {
  const other = await openPlayer(chrome);
  await play(other);
  const popup = await openPopupOver(chrome, player);
  const effectSwitch = popup.getByRole("switch", { name: "Effect" });

  await effectSwitch.click();
  await expect(popup.getByRole("status")).toHaveText("The effect is on.");
  await expect(effectSwitch).toBeChecked();
  expect(await speed(player)).toEqual(SLOWED);
  await expect.poll(() => speed(other)).toEqual(SLOWED);

  await effectSwitch.click();
  await expect(popup.getByRole("status")).toHaveText("The effect is off.");
  await expect(effectSwitch).not.toBeChecked();
  expect(await speed(player)).toEqual(ORIGINAL);
  await expect.poll(() => speed(other)).toEqual(ORIGINAL);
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

for (const [group, name, field] of SLIDERS) {
  test(`saves the ${group} control ${name} as it moves`, async ({ chrome, player }) => {
    const popup = await openPopupOver(chrome, player);
    await popup.getByRole("button", { name: "Slowed + reverb" }).click();
    const slider = getSlider(popup, group, name);
    const textBefore = await slider.getAttribute("aria-valuetext");
    const saved = async () =>
      new RegExp(`"${field}":([^,}]+)`).exec(await readSavedSettings(popup))?.[1];
    const savedBefore = await saved();

    await slider.press("ArrowLeft");
    await expect(slider).not.toHaveAttribute("aria-valuetext", textBefore ?? "");
    await expect.poll(saved).not.toBe(savedBefore);
    await expect(popup.locator("[aria-pressed=true]")).toHaveCount(0);

    const textAfter = await slider.getAttribute("aria-valuetext");
    await expectPopupStatus(popup, player, "The effect is off.");
    await expect(slider).toHaveAttribute("aria-valuetext", textAfter ?? "");
  });
}

test("changes the speed and the pitch of the playing video", async ({ chrome, player }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.getByRole("switch", { name: "Effect" }).click();
  await popup.getByRole("button", { name: "Nightcore" }).click();
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);

  for (let step = 0; step < 10; step += 1) {
    await getSlider(popup, "Speed", "Speed").press("ArrowRight");
  }
  await popup.getByRole("checkbox", { name: "Keep original pitch" }).check();
  await expect.poll(() => speed(player)).toEqual({ rate: 1.35, keepsPitch: true });
});

test("disables the controls that cannot be heard", async ({ chrome, player }) => {
  const popup = await openPopupOver(chrome, player);
  await popup.getByRole("button", { name: "Original" }).click();
  await expect(getSlider(popup, "Bass", "Below")).toBeDisabled();
  await expect(getSlider(popup, "Reverb", "Tail")).toBeDisabled();

  await getSlider(popup, "Bass", "Boost").press("ArrowRight");
  await getSlider(popup, "Reverb", "Mix").press("ArrowRight");
  await expect(getSlider(popup, "Bass", "Below")).toBeEnabled();
  await expect(getSlider(popup, "Reverb", "Tail")).toBeEnabled();
});

test("keeps the settings available without a video", async ({ chrome, player }) => {
  await player.evaluate(() => document.querySelector("video")?.remove());
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "Open a video to use Afterglow.");
  await expect(popup.getByRole("switch", { name: "Effect" })).toBeDisabled();
  await popup.getByRole("button", { name: "Nightcore" }).click();
  await expect.poll(() => readSavedSettings(popup)).toContain('"playbackRate":1.25');
});
