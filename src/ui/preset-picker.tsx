import type { EffectSettings } from "@/core/effect-settings";
import type { Preset } from "@/core/presets";
import { PresetButton } from "@/ui/preset-button";

interface PresetPickerProps {
  readonly label: string;
  readonly className: string;
  readonly presets: readonly Preset[];
  readonly selected: Preset | undefined;
  readonly onSelect: (settings: EffectSettings) => void;
}

export function PresetPicker({
  label,
  className,
  presets,
  selected,
  onSelect,
}: PresetPickerProps) {
  return (
    <div role="group" aria-label={label} className={className}>
      {presets.map((preset) => (
        <PresetButton
          key={preset.name}
          preset={preset}
          selected={preset === selected}
          onSelect={onSelect}
        />
      ))}
    </div>
  );
}
