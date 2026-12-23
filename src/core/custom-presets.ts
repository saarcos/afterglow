import { normalizeSettings } from "@/core/effect-settings";
import { listPresets, type Preset } from "@/core/presets";

export const MAX_PRESET_NAME_LENGTH = 40;

export type PresetNameStatus = "available" | "empty" | "built-in" | "taken";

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

export function checkPresetName(
  name: string,
  customPresets: readonly Preset[],
): PresetNameStatus {
  if (name.trim() === "") return "empty";
  if (listPresets([]).some((preset) => hasName(preset, name))) return "built-in";
  return customPresets.some((preset) => hasName(preset, name)) ? "taken" : "available";
}

export function storePreset(
  customPresets: readonly Preset[],
  { name, settings }: Preset,
): readonly Preset[] {
  const stored = { name: name.trim(), settings };
  return customPresets.some((preset) => hasName(preset, name))
    ? customPresets.map((preset) => (hasName(preset, name) ? stored : preset))
    : [...customPresets, stored];
}

export function renamePreset(
  customPresets: readonly Preset[],
  renamed: Preset,
  name: string,
): readonly Preset[] {
  return customPresets.map((preset) =>
    preset === renamed ? { ...preset, name: name.trim() } : preset,
  );
}

export function deletePreset(
  customPresets: readonly Preset[],
  deleted: Preset,
): readonly Preset[] {
  return customPresets.filter((preset) => preset !== deleted);
}

function restorePreset(saved: unknown): Preset | undefined {
  if (typeof saved !== "object" || saved === null) return undefined;
  if (!("name" in saved) || !("settings" in saved)) return undefined;
  const { name, settings } = saved;
  if (typeof name !== "string" || name.trim() === "") return undefined;
  if (typeof settings !== "object" || settings === null) return undefined;
  return { name: name.trim(), settings: normalizeSettings(settings) };
}

function hasName(preset: Preset, name: string): boolean {
  return toNameKey(preset.name) === toNameKey(name);
}

function toNameKey(name: string): string {
  return name.trim().toLowerCase();
}
