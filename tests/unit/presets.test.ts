import { describe, expect, it } from "vitest";
import { NEUTRAL_SETTINGS, normalizeSettings } from "@/core/effect-settings";
import { BUILT_IN_PRESETS, findNextPreset, findPreset, listPresets, restoreSettings } from "@/core/presets";

const PRESETS = listPresets([]);
const CUSTOM = {
  name: "Night drive",
  settings: { ...BUILT_IN_PRESETS.nightcore.settings, playbackRate: 1.3 },
};
const LAST_CUSTOM = {
  name: "Last",
  settings: { ...BUILT_IN_PRESETS.nightcore.settings, playbackRate: 1.4 },
};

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
    expect(findPreset(normalizeSettings(preset.settings), PRESETS)).toBe(preset);
  });

  it("finds none for adjusted settings", () => {
    const adjusted = { ...BUILT_IN_PRESETS.nightcore.settings, playbackRate: 1.3 };
    expect(findPreset(adjusted, PRESETS)).toBeUndefined();
  });
});

describe("findNextPreset", () => {
  it("goes through every preset and returns to the first", () => {
    const presets = Object.values(BUILT_IN_PRESETS);
    const visited = presets.map((preset) => findNextPreset(preset.settings, PRESETS));
    expect(visited).toEqual([...presets.slice(1), presets[0]]);
  });

  it("starts from the first preset when the settings match none", () => {
    expect(findNextPreset(CUSTOM.settings, PRESETS)).toBe(BUILT_IN_PRESETS.original);
  });

  it("continues with the custom presets and returns to the first", () => {
    const presets = listPresets([CUSTOM, LAST_CUSTOM]);
    expect(findNextPreset(BUILT_IN_PRESETS.loFi.settings, presets)).toBe(CUSTOM);
    expect(findNextPreset(CUSTOM.settings, presets)).toBe(LAST_CUSTOM);
    expect(findNextPreset(LAST_CUSTOM.settings, presets)).toBe(BUILT_IN_PRESETS.original);
  });

  it("does not get stuck on presets with the same settings", () => {
    const repeated = { name: "Copy", settings: BUILT_IN_PRESETS.original.settings };
    const presets = listPresets([repeated, LAST_CUSTOM]);
    expect(findNextPreset(BUILT_IN_PRESETS.loFi.settings, presets)).toBe(LAST_CUSTOM);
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
