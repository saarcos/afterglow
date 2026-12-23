import { useState } from "react";
import { checkPresetName } from "@/core/custom-presets";
import type { Preset } from "@/core/presets";
import { Confirmation } from "@/ui/confirmation";
import { NAME_PROBLEMS } from "@/ui/name-problems";
import { PresetNameForm } from "@/ui/preset-name-form";

interface SavePresetProps {
  readonly presets: readonly Preset[];
  readonly selected: Preset | undefined;
  readonly onSave: (name: string) => void;
}

export function SavePreset({ presets, selected, onSave }: SavePresetProps) {
  const [repeatedName, setRepeatedName] = useState<string>();
  const [isReplacing, setIsReplacing] = useState(false);

  if (selected) return <p>Move any control to save a new preset.</p>;
  if (isReplacing && repeatedName !== undefined) {
    return (
      <Confirmation
        question={`Replace "${repeatedName}" with the current settings?`}
        confirmLabel="Replace"
        onConfirm={() => {
          setIsReplacing(false);
          setRepeatedName(undefined);
          onSave(repeatedName);
        }}
        onCancel={() => {
          setIsReplacing(false);
        }}
      />
    );
  }
  return (
    <PresetNameForm
      label="New preset name"
      submitLabel="Save"
      initialName={repeatedName ?? ""}
      autoFocus={repeatedName !== undefined}
      findProblem={(name) => {
        const status = checkPresetName(name, presets);
        return status === "taken" ? undefined : NAME_PROBLEMS[status];
      }}
      onSubmit={(name) => {
        if (checkPresetName(name, presets) === "taken") {
          setRepeatedName(name);
          setIsReplacing(true);
        } else {
          setRepeatedName(undefined);
          onSave(name);
        }
      }}
    />
  );
}
