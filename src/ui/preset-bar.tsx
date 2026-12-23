import type { Preset } from "@/core/presets";
import { CustomPresetActions } from "@/ui/custom-preset-actions";
import { SavePreset } from "@/ui/save-preset";

interface PresetBarProps {
  readonly customPresets: readonly Preset[];
  readonly selected: Preset | undefined;
  readonly onSave: (name: string) => void;
  readonly onRename: (preset: Preset, name: string) => void;
  readonly onDelete: (preset: Preset) => void;
}

export function PresetBar({
  customPresets,
  selected,
  onSave,
  onRename,
  onDelete,
}: PresetBarProps) {
  return (
    <div className="preset-bar">
      {selected === undefined && <SavePreset presets={customPresets} onSave={onSave} />}
      {selected && !customPresets.includes(selected) && (
        <p>Move any control to save your own preset.</p>
      )}
      {selected && customPresets.includes(selected) && (
        <CustomPresetActions
          key={selected.name}
          preset={selected}
          others={customPresets.filter((other) => other !== selected)}
          onRename={(name) => {
            onRename(selected, name);
          }}
          onDelete={() => {
            onDelete(selected);
          }}
        />
      )}
    </div>
  );
}
