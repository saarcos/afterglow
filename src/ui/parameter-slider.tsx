import type { CSSProperties, ReactNode } from "react";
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
  readonly onPoint: () => void;
  readonly children?: ReactNode;
}

type SliderStyle = CSSProperties & Record<"--fill", number>;

export function ParameterSlider({
  label,
  parameter,
  value,
  disabled = false,
  onChange,
  onPoint,
  children,
}: ParameterSliderProps) {
  const text = formatParameter(value, parameter);
  const range = getSliderRange(parameter);
  const position = toSliderPosition(value, parameter);
  const style: SliderStyle = { "--fill": (position - range.min) / (range.max - range.min) };

  return (
    <div className="parameter" onPointerEnter={onPoint} onFocus={onPoint}>
      <div className="parameter-heading">
        <span>{label}</span>
        {children}
        <span className="parameter-value" aria-hidden="true">{text}</span>
      </div>
      <input
        type="range"
        {...range}
        value={position}
        disabled={disabled}
        style={style}
        title="Double-click to reset"
        aria-label={label}
        aria-valuetext={text}
        onChange={({ target }) => {
          onChange(fromSliderPosition(target.valueAsNumber, parameter));
        }}
        onDoubleClick={() => {
          onChange(parameter.neutral);
        }}
      />
    </div>
  );
}
