import type { EffectSettings } from "@/core/effect-settings";
import { listPresets, type Preset } from "@/core/presets";
import { PresetButton } from "@/ui/preset-button";

interface PresetPickerProps {
  readonly selected: Preset | undefined;
  readonly onSelect: (settings: EffectSettings) => void;
}

export function PresetPicker({ selected, onSelect }: PresetPickerProps) {
  return (
    <fieldset className="presets">
      <legend>Presets</legend>
      {listPresets([]).map((preset) => (
        <PresetButton
          key={preset.name}
          preset={preset}
          selected={preset === selected}
          onSelect={onSelect}
        />
      ))}
    </fieldset>
  );
}
