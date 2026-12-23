import { useEffect, useRef } from "react";
import type { EffectSettings } from "@/core/effect-settings";
import type { Preset } from "@/core/presets";

interface PresetButtonProps {
  readonly preset: Preset;
  readonly selected: boolean;
  readonly onSelect: (settings: EffectSettings) => void;
}

export function PresetButton({ preset, selected, onSelect }: PresetButtonProps) {
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (selected) button.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [selected]);

  return (
    <button
      ref={button}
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
