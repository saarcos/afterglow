import { describe, expect, it } from "vitest";
import {
  checkPresetName,
  deletePreset,
  renamePreset,
  restoreCustomPresets,
  storePreset,
} from "@/core/custom-presets";
import { NEUTRAL_SETTINGS } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";

const SAVED = { name: "Night drive", settings: BUILT_IN_PRESETS.loFi.settings };

const OTHER = { name: "Another", settings: NEUTRAL_SETTINGS };

describe("restoreCustomPresets", () => {
  it.each([undefined, null, "broken", 7, {}])("starts empty from %o", (saved) => {
    expect(restoreCustomPresets(saved)).toEqual([]);
  });

  it("keeps saved presets in order", () => {
    const presets = [SAVED, OTHER];
    expect(restoreCustomPresets(presets)).toEqual(presets);
  });

  it.each([
    null,
    "broken",
    {},
    { name: "No settings" },
    { name: "Damaged settings", settings: "broken" },
    { name: 7, settings: NEUTRAL_SETTINGS },
    { name: "  ", settings: NEUTRAL_SETTINGS },
    { name: "night DRIVE", settings: NEUTRAL_SETTINGS },
  ])("discards only the damaged entry %o", (damaged) => {
    expect(restoreCustomPresets([SAVED, damaged])).toEqual([SAVED]);
  });

  it("completes the settings of an old preset", () => {
    const old = { name: "Old", settings: { playbackRate: 0.7 } };
    expect(restoreCustomPresets([old])).toEqual([
      { name: "Old", settings: { ...NEUTRAL_SETTINGS, playbackRate: 0.7 } },
    ]);
  });
});

describe("checkPresetName", () => {
  it.each([
    ["", "empty"],
    ["   ", "empty"],
    ["Nightcore", "built-in"],
    [" lo-FI ", "built-in"],
    ["Night drive", "taken"],
    [" NIGHT drive ", "taken"],
    ["Night", "available"],
  ])("finds that %o is %s", (name, status) => {
    expect(checkPresetName(name, [SAVED])).toBe(status);
  });
});

describe("storePreset", () => {
  it("adds a new preset at the end without surrounding spaces", () => {
    expect(storePreset([SAVED], { ...OTHER, name: " Another " })).toEqual([SAVED, OTHER]);
  });

  it("replaces the preset with the same name in its place", () => {
    const replacement = { name: "night drive", settings: NEUTRAL_SETTINGS };
    expect(storePreset([SAVED, OTHER], replacement)).toEqual([replacement, OTHER]);
  });
});

describe("renamePreset", () => {
  it("changes only the name of that preset", () => {
    expect(renamePreset([SAVED, OTHER], SAVED, " Dawn ")).toEqual([
      { name: "Dawn", settings: SAVED.settings },
      OTHER,
    ]);
  });
});

describe("deletePreset", () => {
  it("removes only that preset", () => {
    expect(deletePreset([SAVED, OTHER], SAVED)).toEqual([OTHER]);
  });
});
