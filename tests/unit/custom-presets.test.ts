import { describe, expect, it } from "vitest";
import { restoreCustomPresets } from "@/core/custom-presets";
import { NEUTRAL_SETTINGS } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";

const SAVED = { name: "Night drive", settings: BUILT_IN_PRESETS.loFi.settings };

describe("restoreCustomPresets", () => {
  it.each([undefined, null, "broken", 7, {}])("starts empty from %o", (saved) => {
    expect(restoreCustomPresets(saved)).toEqual([]);
  });

  it("keeps saved presets in order", () => {
    const presets = [SAVED, { name: "Another", settings: NEUTRAL_SETTINGS }];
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
