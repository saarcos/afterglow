import { expect, type BrowserContext, type Page } from "@playwright/test";
import {
  expectPopupStatus,
  launchChrome,
  NIGHTCORE,
  openPlayer,
  openPopup,
  play,
  speed,
  test,
} from "./extension-fixture";

const NIGHT_DRIVE = { rate: 1.26, keepsPitch: false };

function getApplyButton(popup: Page, name: string) {
  return popup.getByRole("button", { name, exact: true });
}

async function adjustNightcore(popup: Page, steps: number): Promise<void> {
  await getApplyButton(popup, "Nightcore").click();
  for (let step = 0; step < steps; step += 1) {
    await popup.getByRole("slider", { name: "Speed" }).press("ArrowRight");
  }
}

async function submitName(popup: Page, name: string): Promise<void> {
  await popup.getByRole("textbox", { name: "New preset name" }).fill(name);
  await popup.getByRole("button", { name: "Save", exact: true }).click();
}

async function openPopupWithNightDrive(chrome: BrowserContext, player: Page): Promise<Page> {
  const popup = await openPopup(chrome);
  await expectPopupStatus(popup, player, "The effect is off.");
  await adjustNightcore(popup, 1);
  await submitName(popup, "Night drive");
  await expect(getApplyButton(popup, "Night drive")).toHaveAttribute("aria-pressed", "true");
  return popup;
}

function readSavedPresets(popup: Page): Promise<unknown> {
  return popup.evaluate(async () => {
    const { customPresets } = await globalThis.chrome.storage.local.get<{
      customPresets?: { name: string; settings: { playbackRate: number } }[];
    }>("customPresets");
    return customPresets?.map(({ name, settings }) => [name, settings.playbackRate]);
  });
}

test("saves a preset and applies it while the video plays", async ({
  chrome,
  player,
  pageErrors,
}) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await expect.poll(() => readSavedPresets(popup)).toEqual([["Night drive", 1.26]]);
  await popup.getByRole("switch", { name: "Effect" }).click();

  await getApplyButton(popup, "Nightcore").click();
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);
  await getApplyButton(popup, "Night drive").click();
  await expect.poll(() => speed(player)).toEqual(NIGHT_DRIVE);

  await popup.getByRole("slider", { name: "Speed" }).press("ArrowRight");
  await expect(getApplyButton(popup, "Night drive")).toHaveAttribute("aria-pressed", "false");
  expect(await readSavedPresets(popup)).toEqual([["Night drive", 1.26]]);
  expect(pageErrors).toEqual([]);
});

test("asks before replacing a preset with the same name", async ({ chrome, player }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await adjustNightcore(popup, 3);

  await submitName(popup, "night DRIVE");
  await popup.getByRole("button", { name: "Cancel" }).click();
  await expect(popup.getByRole("textbox", { name: "New preset name" })).toHaveValue("night DRIVE");
  expect(await readSavedPresets(popup)).toEqual([["Night drive", 1.26]]);

  await popup.getByRole("button", { name: "Save", exact: true }).click();
  await popup.getByRole("button", { name: "Replace" }).click();
  await expect.poll(() => readSavedPresets(popup)).toEqual([["night DRIVE", 1.28]]);
  await expect(getApplyButton(popup, "night DRIVE")).toHaveAttribute("aria-pressed", "true");
});

test("rejects empty and built-in names", async ({ chrome, player }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await adjustNightcore(popup, 2);

  await submitName(popup, "  ");
  await expect(popup.getByRole("alert")).toHaveText("Write a name.");
  await submitName(popup, "nightcore");
  await expect(popup.getByRole("alert")).toContainText("Built-in presets cannot be changed.");
  expect(await readSavedPresets(popup)).toEqual([["Night drive", 1.26]]);
});

test("offers to save only settings that are not a preset yet", async ({ chrome, player }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await expect(popup.getByRole("textbox", { name: "New preset name" })).toHaveCount(0);
  await popup.getByRole("slider", { name: "Speed" }).press("ArrowRight");
  await expect(popup.getByRole("textbox", { name: "New preset name" })).toHaveValue("");
});

test("renames a preset without replacing another", async ({ chrome, player }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await adjustNightcore(popup, 2);
  await submitName(popup, "Dawn");

  await popup.getByRole("button", { name: "Rename Dawn" }).click();
  const newName = popup.getByRole("textbox", { name: "New name for Dawn" });
  await newName.fill("Night drive");
  await newName.press("Enter");
  await expect(popup.getByRole("alert")).toHaveText(
    "Another preset has that name. Choose another one.",
  );

  await newName.fill("Sunrise");
  await newName.press("Enter");
  await expect(getApplyButton(popup, "Sunrise")).toHaveAttribute("aria-pressed", "true");
  await expect
    .poll(() => readSavedPresets(popup))
    .toEqual([
      ["Night drive", 1.26],
      ["Sunrise", 1.27],
    ]);
});

test("deletes a preset only after confirming", async ({ chrome, player }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  const deleteButton = popup.getByRole("button", { name: "Delete Night drive" });

  await deleteButton.click();
  await popup.getByRole("button", { name: "Cancel" }).click();
  await expect(getApplyButton(popup, "Night drive")).toBeVisible();
  expect(await readSavedPresets(popup)).toEqual([["Night drive", 1.26]]);

  await deleteButton.click();
  await popup.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(getApplyButton(popup, "Night drive")).toHaveCount(0);
  await expect.poll(() => readSavedPresets(popup)).toEqual([]);
  await expect(popup.getByRole("slider", { name: "Speed" })).toHaveAttribute(
    "aria-valuetext",
    /1\.26/,
  );
});

test("goes through custom presets with the shortcut", async ({ chrome, player }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await getApplyButton(popup, "Lo-fi").click();
  await player.bringToFront();
  await player.keyboard.press("Alt+KeyA");
  await expect.poll(() => speed(player)).toEqual({ rate: 0.95, keepsPitch: false });

  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Night drive");
  expect(await speed(player)).toEqual(NIGHT_DRIVE);
  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Original");
});

test("keeps the custom presets after restarting Chrome", async ({}, testInfo) => {
  const profile = testInfo.outputPath("profile");
  const before = await launchChrome(profile);
  const player = await openPlayer(before);
  await play(player);
  const popup = await openPopupWithNightDrive(before, player);
  await expect.poll(() => readSavedPresets(popup)).toEqual([["Night drive", 1.26]]);
  await before.close();

  const after = await launchChrome(profile);
  const reopened = await openPopup(after);
  await expect(getApplyButton(reopened, "Night drive")).toHaveAttribute("aria-pressed", "true");
  await after.close();
});

test("discards only the damaged custom presets", async ({ chrome, player, pageErrors }) => {
  const popup = await openPopupWithNightDrive(chrome, player);
  await popup.evaluate(async () => {
    const { customPresets } = await globalThis.chrome.storage.local.get<{
      customPresets: unknown[];
    }>("customPresets");
    await globalThis.chrome.storage.local.set({
      customPresets: ["broken", { name: "Empty" }, ...customPresets],
    });
  });
  await expectPopupStatus(popup, player, "The effect is off.");
  await expect(getApplyButton(popup, "Night drive")).toBeVisible();
  await expect(popup.getByRole("button", { name: "Empty" })).toHaveCount(0);
  expect(pageErrors).toEqual([]);
});
