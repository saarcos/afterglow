import { BUILT_IN_PRESETS } from "@/core/presets";
import { expect, openPopupOver, readStorage, test } from "./evidence";
import { speed } from "./harness";

test("built-in-presets", async ({ player, pageErrors, prove }) => {
  const popup = await openPopupOver(player, "The effect is off.");
  await popup.getByRole("switch", { name: "Effect" }).click();
  await expect(popup.getByRole("status")).toHaveText("The effect is on.");

  for (const [key, { name, settings }] of Object.entries(BUILT_IN_PRESETS)) {
    const button = popup.getByRole("button", { name, exact: true });
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() => speed(player))
      .toEqual({ rate: settings.playbackRate, keepsPitch: settings.keepPitch });
    await expect.poll(async () => (await readStorage(popup))["settings"]).toEqual(settings);
    await prove(key, { player, popup });
  }

  await player.bringToFront();
  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Original");
  await prove("shortcut-wraps-to-original", { player });
  expect(pageErrors).toEqual([]);
});
