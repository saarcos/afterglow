import { expect, openPopupOver, readStorage, test } from "./evidence";
import { speed } from "./harness";

const SLIDERS = [
  "Speed",
  "Volume",
  "Bass",
  "Below",
  "Saturation",
  "Treble",
  "Reverb",
  "Tail",
  "Pre-delay",
  "Brightness",
];

test("controls", async ({ player, pageErrors, prove }) => {
  const popup = await openPopupOver(player, "The effect is off.");
  const getSlider = (name: string) => popup.getByRole("slider", { name, exact: true });
  const readSettings = async () => (await readStorage(popup))["settings"];
  await popup.getByRole("switch", { name: "Effect" }).click();
  await popup.getByRole("button", { name: "Slowed + reverb" }).click();
  await expect(popup.getByRole("slider")).toHaveCount(SLIDERS.length);
  await prove("before", { player, popup });

  for (const name of SLIDERS) {
    const slider = getSlider(name);
    const textBefore = await slider.getAttribute("aria-valuetext");
    const savedBefore = await readSettings();
    await slider.press(name === "Saturation" ? "ArrowRight" : "ArrowLeft");
    await expect(slider).not.toHaveAttribute("aria-valuetext", textBefore ?? "");
    await expect.poll(readSettings).not.toEqual(savedBefore);
  }
  await expect.poll(async () => (await speed(player)).rate).toBe(0.84);
  await prove("every-slider-moved", { player, popup });

  await popup.getByRole("checkbox", { name: "Keep pitch" }).check();
  await expect.poll(() => speed(player)).toEqual({ rate: 0.84, keepsPitch: true });
  await prove("keep-pitch", { player, popup });

  await getSlider("Bass").dblclick();
  await expect(getSlider("Bass")).toHaveAttribute("aria-valuetext", "0 dB");
  await expect(getSlider("Below")).toBeDisabled();
  await prove("bass-reset", { player, popup });
  expect(pageErrors).toEqual([]);
});
