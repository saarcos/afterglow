import { describe, expect, it } from "vitest";
import { EFFECT_PARAMETERS, NEUTRAL_SETTINGS, normalizeSettings } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";

const SAVED = BUILT_IN_PRESETS.slowedReverb.settings;

describe("normalizeSettings", () => {
  it("keeps valid settings as they are", () => {
    expect(normalizeSettings(SAVED)).toEqual(SAVED);
    expect(normalizeSettings({ ...SAVED, keepPitch: true }).keepPitch).toBe(true);
  });

  it.each([undefined, null, "slowed", 3, [], {}])("turns %o into neutral settings", (saved) => {
    expect(normalizeSettings(saved)).toEqual(NEUTRAL_SETTINGS);
  });

  it("completes missing fields with neutral values and keeps the rest", () => {
    const saved = { playbackRate: 0.85, bass: { gainDb: 6 } };
    expect(normalizeSettings(saved)).toEqual({
      ...NEUTRAL_SETTINGS,
      playbackRate: 0.85,
      bass: { ...NEUTRAL_SETTINGS.bass, gainDb: 6 },
    });
  });

  it("drops unknown fields at every level", () => {
    const saved = { ...SAVED, echo: 1, bass: { ...SAVED.bass, width: 2 } };
    expect(normalizeSettings(saved)).toEqual(SAVED);
  });

  it("replaces values of the wrong type with neutral ones", () => {
    const saved = { ...SAVED, playbackRate: "0.5", keepPitch: "yes", bass: 6, outputGainDb: NaN };
    expect(normalizeSettings(saved)).toEqual({
      ...SAVED,
      playbackRate: NEUTRAL_SETTINGS.playbackRate,
      keepPitch: NEUTRAL_SETTINGS.keepPitch,
      bass: NEUTRAL_SETTINGS.bass,
      outputGainDb: NEUTRAL_SETTINGS.outputGainDb,
    });
  });

  it("moves out-of-range values to the nearest limit", () => {
    const { playbackRate, reverb } = EFFECT_PARAMETERS;
    const settings = normalizeSettings({ playbackRate: 9, reverb: { tailSeconds: -1 } });
    expect(settings.playbackRate).toBe(playbackRate.max);
    expect(settings.reverb.tailSeconds).toBe(reverb.tailSeconds.min);
  });
});
