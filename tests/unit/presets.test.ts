import { describe, expect, it } from "vitest";
import { normalizeSettings } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";

describe("BUILT_IN_PRESETS", () => {
  it.each(Object.values(BUILT_IN_PRESETS))("keeps $name within range", ({ settings }) => {
    expect(normalizeSettings(settings)).toEqual(settings);
  });

  it("has no repeated settings", () => {
    const settings = Object.values(BUILT_IN_PRESETS).map((preset) => JSON.stringify(preset.settings));
    expect(new Set(settings).size).toBe(settings.length);
  });
});
