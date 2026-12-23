import { useState } from "react";
import { checkPresetName } from "@/core/custom-presets";
import type { EffectSettings } from "@/core/effect-settings";
import type { Preset } from "@/core/presets";
import { Confirmation } from "@/ui/confirmation";
import { NAME_PROBLEMS } from "@/ui/name-problems";
import { PresetButton } from "@/ui/preset-button";
import { PresetNameForm } from "@/ui/preset-name-form";

interface CustomPresetRowProps {
  readonly preset: Preset;
  readonly others: readonly Preset[];
  readonly selected: boolean;
  readonly onSelect: (settings: EffectSettings) => void;
  readonly onRename: (name: string) => void;
  readonly onDelete: () => void;
}

export function CustomPresetRow({
  preset,
  others,
  selected,
  onSelect,
  onRename,
  onDelete,
}: CustomPresetRowProps) {
  const [mode, setMode] = useState<"idle" | "renaming" | "deleting">("idle");
  const returnToIdle = () => {
    setMode("idle");
  };

  if (mode === "renaming") {
    return (
      <PresetNameForm
        label={`New name for ${preset.name}`}
        submitLabel="Rename"
        initialName={preset.name}
        autoFocus
        findProblem={(name) => NAME_PROBLEMS[checkPresetName(name, others)]}
        onSubmit={(name) => {
          returnToIdle();
          onRename(name);
        }}
      >
        <button type="button" onClick={returnToIdle}>
          Cancel
        </button>
      </PresetNameForm>
    );
  }
  if (mode === "deleting") {
    return (
      <Confirmation
        question={`Delete "${preset.name}"? This cannot be undone.`}
        confirmLabel="Delete"
        onConfirm={onDelete}
        onCancel={returnToIdle}
      />
    );
  }
  return (
    <>
      <PresetButton preset={preset} selected={selected} onSelect={onSelect} />
      <button
        type="button"
        aria-label={`Rename ${preset.name}`}
        onClick={() => {
          setMode("renaming");
        }}
      >
        Rename
      </button>
      <button
        type="button"
        aria-label={`Delete ${preset.name}`}
        onClick={() => {
          setMode("deleting");
        }}
      >
        Delete
      </button>
    </>
  );
}
