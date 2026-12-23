import { describe, expect, it } from "vitest";
import { NEUTRAL_SETTINGS, type EffectSettings } from "@/core/effect-settings";
import { calculateLandscape, LANDSCAPE_WIDTH } from "@/core/landscape";

const REVERB = { ...NEUTRAL_SETTINGS.reverb, mix: 0.5 };

function getRidgeEnds(settings: EffectSettings): { left: number; right: number } {
  const { ridge } = calculateLandscape(settings);
  return { left: ridge[0]?.y ?? NaN, right: ridge.at(-1)?.y ?? NaN };
}

function getSun(settings: EffectSettings) {
  const { suns } = calculateLandscape(settings);
  return { sun: suns.at(-1), firstEcho: suns.at(-2), lastEcho: suns[0] };
}

describe("calculateLandscape", () => {
  it("covers the whole width", () => {
    const { ridge } = calculateLandscape(NEUTRAL_SETTINGS);
    expect(ridge[0]?.x).toBe(0);
    expect(ridge.at(-1)?.x).toBe(LANDSCAPE_WIDTH);
  });

  it("raises only the left with the bass", () => {
    const neutral = getRidgeEnds(NEUTRAL_SETTINGS);
    const boosted = getRidgeEnds({
      ...NEUTRAL_SETTINGS,
      bass: { gainDb: 12, frequencyHz: 110 },
    });
    expect(boosted.left).toBeLessThan(neutral.left - 10);
    expect(boosted.right).toBeCloseTo(neutral.right);
  });

  it("lowers only the right when the treble is cut", () => {
    const neutral = getRidgeEnds(NEUTRAL_SETTINGS);
    const muffled = getRidgeEnds({ ...NEUTRAL_SETTINGS, treble: { cutoffHz: 1000 } });
    expect(muffled.right).toBeGreaterThan(neutral.right + 10);
    expect(muffled.left).toBeCloseTo(neutral.left);
  });

  it("makes the hills jagged with the saturation", () => {
    const countPeaks = (settings: EffectSettings) => {
      const heights = calculateLandscape(settings).ridge.map(({ y }) => y);
      return heights.filter(
        (y, index) => y < (heights[index - 1] ?? -Infinity) && y < (heights[index + 1] ?? -Infinity),
      ).length;
    };
    expect(countPeaks(NEUTRAL_SETTINGS)).toBeLessThan(5);
    expect(countPeaks({ ...NEUTRAL_SETTINGS, saturation: 1 })).toBeGreaterThan(30);
  });

  it("raises the sun with the speed", () => {
    const slow = getSun({ ...NEUTRAL_SETTINGS, playbackRate: 0.5 }).sun;
    const fast = getSun({ ...NEUTRAL_SETTINGS, playbackRate: 1.5 }).sun;
    expect(fast?.y).toBeLessThan(slow?.y ?? NaN);
  });

  it("shows no echoes without reverb", () => {
    const { suns } = calculateLandscape(NEUTRAL_SETTINGS);
    expect(suns.filter(({ opacity }) => opacity > 0)).toHaveLength(1);
  });

  it("fades the echoes away from the sun", () => {
    const { sun, firstEcho, lastEcho } = getSun({ ...NEUTRAL_SETTINGS, reverb: REVERB });
    expect(firstEcho?.x).toBeGreaterThan(sun?.x ?? NaN);
    expect(lastEcho?.x).toBeGreaterThan(firstEcho?.x ?? NaN);
    expect(lastEcho?.opacity).toBeLessThan(firstEcho?.opacity ?? NaN);
  });

  it("spreads the echoes with the tail and moves them away with the pre-delay", () => {
    const base = getSun({ ...NEUTRAL_SETTINGS, reverb: REVERB });
    const long = getSun({ ...NEUTRAL_SETTINGS, reverb: { ...REVERB, tailSeconds: 6 } });
    const late = getSun({ ...NEUTRAL_SETTINGS, reverb: { ...REVERB, preDelaySeconds: 0.1 } });
    expect(long.lastEcho?.x).toBeGreaterThan(base.lastEcho?.x ?? NaN);
    expect(late.firstEcho?.x).toBeGreaterThan(base.firstEcho?.x ?? NaN);
  });
});
