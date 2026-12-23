import type { EffectSettings } from "@/core/effect-settings";
import type { Preset } from "@/core/presets";

interface PresetButtonProps {
  readonly preset: Preset;
  readonly selected: boolean;
  readonly onSelect: (settings: EffectSettings) => void;
}

export function PresetButton({ preset, selected, onSelect }: PresetButtonProps) {
  return (
    <button
      type="button"
      className="preset"
      aria-pressed={selected}
      onClick={() => {
        onSelect(preset.settings);
      }}
    >
      {preset.name}
    </button>
  );
}
