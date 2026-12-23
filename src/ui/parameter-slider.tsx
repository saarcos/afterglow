import type { NumericParameter } from "@/core/effect-settings";
import {
  formatParameter,
  fromSliderPosition,
  getSliderRange,
  toSliderPosition,
} from "@/core/parameter-slider";

interface ParameterSliderProps {
  readonly label: string;
  readonly parameter: NumericParameter;
  readonly value: number;
  readonly disabled?: boolean;
  readonly onChange: (value: number) => void;
}

export function ParameterSlider({
  label,
  parameter,
  value,
  disabled = false,
  onChange,
}: ParameterSliderProps) {
  const text = formatParameter(value, parameter);
  return (
    <label className="parameter">
      <span>{label}</span>
      <span className="parameter-value" aria-hidden="true">{text}</span>
      <input
        type="range"
        {...getSliderRange(parameter)}
        value={toSliderPosition(value, parameter)}
        disabled={disabled}
        aria-label={label}
        aria-valuetext={text}
        onChange={({ target }) => {
          onChange(fromSliderPosition(target.valueAsNumber, parameter));
        }}
      />
    </label>
  );
}
