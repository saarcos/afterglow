import { expect, openPopupOver, readStorage, test } from "./evidence";
import { launchChrome, openPlayer, play, speed } from "./harness";

test("custom-presets", async ({ prove }, testInfo) => {
  const profile = testInfo.outputPath("profile");
  const before = await launchChrome(profile);
  const player = await openPlayer(before);
  await play(player);
  const popup = await openPopupOver(player, "The effect is off.");
  const getPreset = (name: string) => popup.getByRole("button", { name, exact: true });
  const readPresets = async () => (await readStorage(popup))["customPresets"];

  await popup.getByRole("switch", { name: "Effect" }).click();
  await getPreset("Nightcore").click();
  await popup.getByRole("slider", { name: "Speed" }).press("ArrowRight");
  await popup.getByRole("textbox", { name: "New preset name" }).fill("Night drive");
  await getPreset("Save").click();
  await expect(getPreset("Night drive")).toHaveAttribute("aria-pressed", "true");
  await expect.poll(readPresets).toMatchObject([
    { name: "Night drive", settings: { playbackRate: 1.26 } },
  ]);
  await prove("saved", { player, popup });

  await getPreset("Original").click();
  await expect.poll(async () => (await speed(player)).rate).toBe(1);
  await getPreset("Night drive").click();
  await expect.poll(async () => (await speed(player)).rate).toBe(1.26);
  await prove("applied", { player, popup });

  await getPreset("Rename Night drive").click();
  await popup.getByRole("textbox", { name: "New name for Night drive" }).fill("Sunrise");
  await getPreset("Rename").click();
  await expect.poll(readPresets).toMatchObject([{ name: "Sunrise" }]);
  await prove("renamed", { player, popup });
  await before.close();

  const after = await launchChrome(profile);
  const reopenedPlayer = await openPlayer(after);
  await play(reopenedPlayer);
  const reopened = await openPopupOver(reopenedPlayer, "The effect is off.");
  const sunrise = reopened.getByRole("button", { name: "Sunrise", exact: true });
  await expect(sunrise).toHaveAttribute("aria-pressed", "true");
  await prove("survives-restart", { player: reopenedPlayer, popup: reopened });

  await reopened.getByRole("button", { name: "Delete Sunrise" }).click();
  await prove("delete-asks", { player: reopenedPlayer, popup: reopened });
  await reopened.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(sunrise).toHaveCount(0);
  await expect.poll(async () => (await readStorage(reopened))["customPresets"]).toEqual([]);
  await prove("deleted", { player: reopenedPlayer, popup: reopened });
  await after.close();
});
