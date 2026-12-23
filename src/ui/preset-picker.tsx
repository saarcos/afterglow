import type { EffectSettings } from "@/core/effect-settings";
import { findPreset, listPresets } from "@/core/presets";

interface PresetPickerProps {
  readonly settings: EffectSettings;
  readonly onSelect: (settings: EffectSettings) => void;
}

export function PresetPicker({ settings, onSelect }: PresetPickerProps) {
  const presets = listPresets([]);
  const selected = findPreset(settings, presets);
  return (
    <fieldset className="presets">
      <legend>Presets</legend>
      {presets.map((preset) => (
        <button
          key={preset.name}
          type="button"
          aria-pressed={preset === selected}
          onClick={() => {
            onSelect(preset.settings);
          }}
        >
          {preset.name}
        </button>
      ))}
    </fieldset>
  );
}
