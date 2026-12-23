import type { FrequencyParameter, NumericParameter } from "@/core/effect-settings";

const POSITIONS_PER_OCTAVE = 24;

export interface SliderRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export function getSliderRange(parameter: NumericParameter): SliderRange {
  if (parameter.unit === "Hz") return { min: 0, max: countPositions(parameter), step: 1 };
  return { min: parameter.min, max: parameter.max, step: parameter.step };
}

export function toSliderPosition(value: number, parameter: NumericParameter): number {
  if (parameter.unit !== "Hz") return value;
  return (countPositions(parameter) * Math.log2(value / parameter.min)) / countOctaves(parameter);
}

export function fromSliderPosition(position: number, parameter: NumericParameter): number {
  if (parameter.unit !== "Hz") return position;
  const last = countPositions(parameter);
  if (position >= last) return parameter.max;
  return parameter.min * 2 ** ((countOctaves(parameter) * position) / last);
}

export function formatParameter(value: number, parameter: NumericParameter): string {
  switch (parameter.unit) {
    case "x":
      return `${value.toFixed(2)}x`;
    case "dB":
      return `${value > 0 ? "+" : ""}${Number(value.toFixed(1))} dB`;
    case "Hz":
      return value < 999.5
        ? `${Math.round(value)} Hz`
        : `${Number((value / 1000).toPrecision(3))} kHz`;
    case "s":
      return parameter.max < 1 ? `${Math.round(value * 1000)} ms` : `${value.toFixed(1)} s`;
    case "ratio":
      return `${Math.round(value * 100)}%`;
  }
}

function countPositions(parameter: FrequencyParameter): number {
  return Math.round(POSITIONS_PER_OCTAVE * countOctaves(parameter));
}

function countOctaves({ min, max }: FrequencyParameter): number {
  return Math.log2(max / min);
}
