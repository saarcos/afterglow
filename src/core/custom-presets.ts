import { normalizeSettings } from "@/core/effect-settings";
import type { Preset } from "@/core/presets";

export function restoreCustomPresets(saved: unknown): readonly Preset[] {
  if (!Array.isArray(saved)) return [];
  const presets = new Map<string, Preset>();
  for (const entry of saved) {
    const preset = restorePreset(entry);
    if (preset && !presets.has(toNameKey(preset.name))) {
      presets.set(toNameKey(preset.name), preset);
    }
  }
  return [...presets.values()];
}

function restorePreset(saved: unknown): Preset | undefined {
  if (typeof saved !== "object" || saved === null) return undefined;
  if (!("name" in saved) || !("settings" in saved)) return undefined;
  const { name, settings } = saved;
  if (typeof name !== "string" || name.trim() === "") return undefined;
  if (typeof settings !== "object" || settings === null) return undefined;
  return { name: name.trim(), settings: normalizeSettings(settings) };
}

function toNameKey(name: string): string {
  return name.trim().toLowerCase();
}
