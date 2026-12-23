import type { FrequencyParameter, NumericParameter } from "@/core/effect-settings";

const FREQUENCY_POSITIONS = 200;

export interface SliderRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export function getSliderRange(parameter: NumericParameter): SliderRange {
  if (parameter.unit === "Hz") return { min: 0, max: FREQUENCY_POSITIONS, step: 1 };
  return { min: parameter.min, max: parameter.max, step: parameter.step };
}

export function toSliderPosition(value: number, parameter: NumericParameter): number {
  if (parameter.unit !== "Hz") return value;
  return (FREQUENCY_POSITIONS * Math.log(value / parameter.min)) / getLogSpan(parameter);
}

export function fromSliderPosition(position: number, parameter: NumericParameter): number {
  if (parameter.unit !== "Hz") return position;
  if (position >= FREQUENCY_POSITIONS) return parameter.max;
  return parameter.min * Math.exp((getLogSpan(parameter) * position) / FREQUENCY_POSITIONS);
}

export function formatParameter(value: number, parameter: NumericParameter): string {
  switch (parameter.unit) {
    case "x":
      return `${value.toFixed(2)}x`;
    case "dB":
      return `${value > 0 ? "+" : ""}${Number(value.toFixed(1))} dB`;
    case "Hz":
      return `${Math.round(value).toLocaleString("en-US")} Hz`;
    case "s":
      return parameter.max < 1 ? `${Math.round(value * 1000)} ms` : `${value.toFixed(1)} s`;
    case "ratio":
      return `${Math.round(value * 100)}%`;
  }
}

function getLogSpan({ min, max }: FrequencyParameter): number {
  return Math.log(max / min);
}
