import { describe, expect, it } from "vitest";
import { calculateToneGainDb, isTrebleOpen } from "@/core/tone-curve";

const BASS = { gainDb: 12, frequencyHz: 100 };
const FLAT_BASS = { gainDb: 0, frequencyHz: 100 };
const OPEN_TREBLE = { cutoffHz: 20_000 };

describe("calculateToneGainDb", () => {
  it.each([20, 100, 1000, 20_000])("is flat at %d Hz with neutral settings", (hertz) => {
    expect(calculateToneGainDb({ bass: FLAT_BASS, treble: OPEN_TREBLE }, hertz)).toBeCloseTo(0);
  });

  it("gives the bass its full boost, half at the chosen frequency and none far above", () => {
    const gainAt = (hertz: number) =>
      calculateToneGainDb({ bass: BASS, treble: OPEN_TREBLE }, hertz);
    expect(gainAt(10)).toBeCloseTo(12, 1);
    expect(gainAt(100)).toBeCloseTo(6);
    expect(gainAt(2000)).toBeCloseTo(0, 1);
  });

  it("cuts 3 dB at the treble cutoff and 12 dB more per octave", () => {
    const gainAt = (hertz: number) =>
      calculateToneGainDb({ bass: FLAT_BASS, treble: { cutoffHz: 1000 } }, hertz);
    expect(gainAt(100)).toBeCloseTo(0, 1);
    expect(gainAt(1000)).toBeCloseTo(-3, 1);
    expect(gainAt(16_000) - gainAt(8000)).toBeCloseTo(-12, 1);
  });
});

describe("isTrebleOpen", () => {
  it("is open only at the highest cutoff", () => {
    expect(isTrebleOpen(OPEN_TREBLE)).toBe(true);
    expect(isTrebleOpen({ cutoffHz: 19_999 })).toBe(false);
  });
});
