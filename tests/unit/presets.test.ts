import { describe, expect, it } from "vitest";
import { NEUTRAL_SETTINGS, normalizeSettings } from "@/core/effect-settings";
import { BUILT_IN_PRESETS, findNextPreset, findPreset, restoreSettings } from "@/core/presets";

describe("BUILT_IN_PRESETS", () => {
  it.each(Object.values(BUILT_IN_PRESETS))("keeps $name within range", ({ settings }) => {
    expect(normalizeSettings(settings)).toEqual(settings);
  });

  it("has no repeated settings", () => {
    const settings = Object.values(BUILT_IN_PRESETS).map((preset) => JSON.stringify(preset.settings));
    expect(new Set(settings).size).toBe(settings.length);
  });
});

describe("findPreset", () => {
  it.each(Object.values(BUILT_IN_PRESETS))("recognizes $name", (preset) => {
    expect(findPreset(normalizeSettings(preset.settings))).toBe(preset);
  });

  it("finds none for adjusted settings", () => {
    const adjusted = { ...BUILT_IN_PRESETS.nightcore.settings, playbackRate: 1.3 };
    expect(findPreset(adjusted)).toBeUndefined();
  });
});

describe("findNextPreset", () => {
  it("goes through every preset and returns to the first", () => {
    const presets = Object.values(BUILT_IN_PRESETS);
    const visited = presets.map((preset) => findNextPreset(preset.settings));
    expect(visited).toEqual([...presets.slice(1), presets[0]]);
  });

  it("starts from the first preset when the settings match none", () => {
    const custom = { ...BUILT_IN_PRESETS.nightcore.settings, playbackRate: 1.3 };
    expect(findNextPreset(custom)).toBe(BUILT_IN_PRESETS.original);
  });
});

describe("restoreSettings", () => {
  it("starts with slowed + reverb when nothing is saved", () => {
    expect(restoreSettings(undefined)).toEqual(BUILT_IN_PRESETS.slowedReverb.settings);
  });

  it("keeps saved settings", () => {
    const { settings } = BUILT_IN_PRESETS.nightcore;
    expect(restoreSettings(settings)).toEqual(settings);
  });

  it.each([null, "slowed", 3, []])("turns damaged settings %o into neutral ones", (saved) => {
    expect(restoreSettings(saved)).toEqual(NEUTRAL_SETTINGS);
  });
});
