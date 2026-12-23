import { restoreCustomPresets } from "@/core/custom-presets";
import type { EffectSettings } from "@/core/effect-settings";
import { restoreSettings, type Preset } from "@/core/presets";

const SETTINGS_KEY = "settings";
const CUSTOM_PRESETS_KEY = "customPresets";

export async function loadSettings(): Promise<EffectSettings> {
  const saved = await chrome.storage.local.get(SETTINGS_KEY);
  return restoreSettings(saved[SETTINGS_KEY]);
}

export async function saveSettings(settings: EffectSettings): Promise<void> {
  await chrome.storage.local.set({ [SETTINGS_KEY]: settings });
}

export function onSettingsSaved(listener: (settings: EffectSettings) => void): void {
  onStored(SETTINGS_KEY, (saved) => {
    listener(restoreSettings(saved));
  });
}

export async function loadCustomPresets(): Promise<readonly Preset[]> {
  const saved = await chrome.storage.local.get(CUSTOM_PRESETS_KEY);
  return restoreCustomPresets(saved[CUSTOM_PRESETS_KEY]);
}

export async function saveCustomPresets(presets: readonly Preset[]): Promise<void> {
  await chrome.storage.local.set({ [CUSTOM_PRESETS_KEY]: presets });
}

export function onCustomPresetsSaved(listener: (presets: readonly Preset[]) => void): void {
  onStored(CUSTOM_PRESETS_KEY, (saved) => {
    listener(restoreCustomPresets(saved));
  });
}

function onStored(key: string, listener: (value: unknown) => void): void {
  chrome.storage.local.onChanged.addListener((changes) => {
    const change = changes[key];
    if (change) listener(change.newValue);
  });
}
