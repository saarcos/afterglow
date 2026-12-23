import type { EffectSettings } from "@/core/effect-settings";
import { restoreSettings } from "@/core/presets";

const SETTINGS_KEY = "settings";
const LAST_SWITCH_KEY = "lastSwitch";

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

export async function shareSwitch(enabled: boolean): Promise<void> {
  await chrome.storage.local.set({
    [LAST_SWITCH_KEY]: { enabled, id: crypto.randomUUID() },
  });
}

export function onSwitchShared(listener: (enabled: boolean) => void): void {
  onStored(LAST_SWITCH_KEY, (saved) => {
    if (typeof saved !== "object" || saved === null || !("enabled" in saved)) return;
    if (typeof saved.enabled === "boolean") listener(saved.enabled);
  });
}

function onStored(key: string, listener: (value: unknown) => void): void {
  chrome.storage.local.onChanged.addListener((changes) => {
    const change = changes[key];
    if (change) listener(change.newValue);
  });
}
