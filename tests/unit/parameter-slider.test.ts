import { describe, expect, it } from "vitest";
import { EFFECT_PARAMETERS } from "@/core/effect-settings";
import {
  formatParameter,
  fromSliderPosition,
  getSliderRange,
  toSliderPosition,
} from "@/core/parameter-slider";

const { playbackRate, bass, reverb, treble, outputGainDb } = EFFECT_PARAMETERS;
const FREQUENCIES = [bass.frequencyHz, reverb.brightnessHz, treble.cutoffHz];

describe("slider positions", () => {
  it.each([playbackRate, bass.gainDb, reverb.mix, outputGainDb])(
    "uses the value itself for linear parameters: %o",
    (parameter) => {
      expect(toSliderPosition(parameter.neutral, parameter)).toBe(parameter.neutral);
      expect(fromSliderPosition(parameter.neutral, parameter)).toBe(parameter.neutral);
    },
  );

  it.each(FREQUENCIES)("reaches both limits of a frequency exactly: %o", (parameter) => {
    const range = getSliderRange(parameter);
    expect(fromSliderPosition(range.min, parameter)).toBe(parameter.min);
    expect(fromSliderPosition(range.max, parameter)).toBe(parameter.max);
    expect(toSliderPosition(parameter.min, parameter)).toBe(range.min);
    expect(toSliderPosition(parameter.max, parameter)).toBeCloseTo(range.max);
  });

  it.each(FREQUENCIES)("returns to the same position after a round trip: %o", (parameter) => {
    const { min, max, step } = getSliderRange(parameter);
    for (let position = min; position <= max; position += step) {
      const value = fromSliderPosition(position, parameter);
      expect(toSliderPosition(value, parameter)).toBeCloseTo(position);
    }
  });

  it.each(FREQUENCIES)("shows a different value at every position: %o", (parameter) => {
    const { max } = getSliderRange(parameter);
    const texts = Array.from({ length: max + 1 }, (_, position) =>
      formatParameter(fromSliderPosition(position, parameter), parameter),
    );
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("gives every doubling of a frequency the same travel", () => {
    const position = (hertz: number) => toSliderPosition(hertz, treble.cutoffHz);
    expect(position(2000) - position(1000)).toBeCloseTo(position(16_000) - position(8000));
  });
});

describe("formatParameter", () => {
  it.each([
    [0.85, playbackRate, "0.85x"],
    [6, bass.gainDb, "+6 dB"],
    [0, bass.gainDb, "0 dB"],
    [-3.5, outputGainDb, "-3.5 dB"],
    [110.4, bass.frequencyHz, "110 Hz"],
    [999.4, treble.cutoffHz, "999 Hz"],
    [999.5, treble.cutoffHz, "1 kHz"],
    [1260, treble.cutoffHz, "1.26 kHz"],
    [20_000, treble.cutoffHz, "20 kHz"],
    [2.8, reverb.tailSeconds, "2.8 s"],
    [0.025, reverb.preDelaySeconds, "25 ms"],
    [0.35, reverb.mix, "35%"],
  ])("writes %d as in %o", (value, parameter, text) => {
    expect(formatParameter(value, parameter)).toBe(text);
  });
});
