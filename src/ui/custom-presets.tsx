import type { EffectSettings } from "@/core/effect-settings";
import type { Preset } from "@/core/presets";
import { CustomPresetRow } from "@/ui/custom-preset-row";
import { SavePreset } from "@/ui/save-preset";

interface CustomPresetsProps {
  readonly presets: readonly Preset[];
  readonly selected: Preset | undefined;
  readonly onSelect: (settings: EffectSettings) => void;
  readonly onSave: (name: string) => void;
  readonly onRename: (preset: Preset, name: string) => void;
  readonly onDelete: (preset: Preset) => void;
}

export function CustomPresets({
  presets,
  selected,
  onSelect,
  onSave,
  onRename,
  onDelete,
}: CustomPresetsProps) {
  return (
    <fieldset className="custom-presets">
      <legend>Your presets</legend>
      {presets.length > 0 && (
        <ul>
          {presets.map((preset) => (
            <li key={preset.name}>
              <CustomPresetRow
                preset={preset}
                others={presets.filter((other) => other !== preset)}
                selected={preset === selected}
                onSelect={onSelect}
                onRename={(name) => {
                  onRename(preset, name);
                }}
                onDelete={() => {
                  onDelete(preset);
                }}
              />
            </li>
          ))}
        </ul>
      )}
      <SavePreset presets={presets} selected={selected} onSave={onSave} />
    </fieldset>
  );
}
