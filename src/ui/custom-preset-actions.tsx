import { useState } from "react";
import { checkPresetName } from "@/core/custom-presets";
import type { Preset } from "@/core/presets";
import { Confirmation } from "@/ui/confirmation";
import { NAME_PROBLEMS } from "@/ui/name-problems";
import { PresetNameForm } from "@/ui/preset-name-form";

interface CustomPresetActionsProps {
  readonly preset: Preset;
  readonly others: readonly Preset[];
  readonly onRename: (name: string) => void;
  readonly onDelete: () => void;
}

export function CustomPresetActions({
  preset,
  others,
  onRename,
  onDelete,
}: CustomPresetActionsProps) {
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
        question={`Delete "${preset.name}"?`}
        confirmLabel="Delete"
        onConfirm={onDelete}
        onCancel={returnToIdle}
      />
    );
  }
  return (
    <>
      <p>{preset.name}</p>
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
