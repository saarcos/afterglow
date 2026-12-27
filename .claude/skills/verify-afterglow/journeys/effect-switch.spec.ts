import { expect, openPopupOver, test } from "./evidence";
import { expectPopupStatus, NIGHTCORE, ORIGINAL, play, SLOWED, speed } from "./harness";

test("effect-switch", async ({ player, pageErrors, prove }) => {
  const popup = await openPopupOver(player, "The effect is off.");
  const effectSwitch = popup.getByRole("switch", { name: "Effect" });
  expect(await speed(player)).toEqual(ORIGINAL);
  await prove("before", { player, popup });

  await effectSwitch.click();
  await expect(popup.getByRole("status")).toHaveText("The effect is on.");
  await expect.poll(() => speed(player)).toEqual(SLOWED);
  await prove("switch-on", { player, popup });

  await effectSwitch.click();
  await expect(popup.getByRole("status")).toHaveText("The effect is off.");
  await expect.poll(() => speed(player)).toEqual(ORIGINAL);
  await prove("switch-off", { player, popup });

  await player.bringToFront();
  await player.keyboard.press("Alt+KeyA");
  await expect(player.getByRole("status")).toHaveText("Afterglow: on");
  expect(await speed(player)).toEqual(SLOWED);
  await prove("shortcut-on", { player });

  await player.keyboard.press("Alt+KeyS");
  await expect(player.getByRole("status")).toHaveText("Afterglow: Nightcore");
  await expect.poll(() => speed(player)).toEqual(NIGHTCORE);

  await player.reload();
  await play(player);
  await expectPopupStatus(popup, player, "The effect is off.");
  expect(await speed(player)).toEqual(ORIGINAL);
  await expect(popup.getByRole("button", { name: "Nightcore" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await prove("reload-off-with-last-settings", { player, popup });
  expect(pageErrors).toEqual([]);
});
