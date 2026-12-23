import { NEUTRAL_SETTINGS, normalizeSettings, type EffectSettings } from "@/core/effect-settings";

export interface Preset {
  readonly name: string;
  readonly settings: EffectSettings;
}

export const BUILT_IN_PRESETS = {
  original: { name: "Original", settings: NEUTRAL_SETTINGS },
  slowedReverb: {
    name: "Slowed + reverb",
    settings: {
      ...NEUTRAL_SETTINGS,
      playbackRate: 0.85,
      bass: { gainDb: 6, frequencyHz: 110 },
      reverb: { mix: 0.35, tailSeconds: 2.8, preDelaySeconds: 0.025, brightnessHz: 5000 },
      outputGainDb: 3.4,
    },
  },
  nightcore: {
    name: "Nightcore",
    settings: { ...NEUTRAL_SETTINGS, playbackRate: 1.25 },
  },
  daycore: {
    name: "Daycore",
    settings: { ...NEUTRAL_SETTINGS, playbackRate: 0.8 },
  },
  bassBoosted: {
    name: "Bass boosted",
    settings: {
      ...NEUTRAL_SETTINGS,
      bass: { gainDb: 12, frequencyHz: 180 },
      outputGainDb: 5,
    },
  },
  saturated: {
    name: "Saturated",
    settings: {
      ...NEUTRAL_SETTINGS,
      bass: { gainDb: 15, frequencyHz: 150 },
      saturation: 0.7,
    },
  },
  loFi: {
    name: "Lo-fi",
    settings: {
      ...NEUTRAL_SETTINGS,
      playbackRate: 0.95,
      reverb: { mix: 0.15, tailSeconds: 1.2, preDelaySeconds: 0.01, brightnessHz: 3000 },
      treble: { cutoffHz: 3500 },
    },
  },
} satisfies Record<string, Preset>;

export function restoreSettings(saved: unknown): EffectSettings {
  return saved === undefined ? BUILT_IN_PRESETS.slowedReverb.settings : normalizeSettings(saved);
}

const BUILT_IN_LIST: readonly Preset[] = Object.values(BUILT_IN_PRESETS);

export function listPresets(customPresets: readonly Preset[]): readonly Preset[] {
  return [...BUILT_IN_LIST, ...customPresets];
}

export function findPreset(
  settings: EffectSettings,
  presets: readonly Preset[],
): Preset | undefined {
  return presets.find((preset) => isSameSettings(preset.settings, settings));
}

export function findNextPreset(settings: EffectSettings, presets: readonly Preset[]): Preset {
  const currentIndex = presets.findIndex((preset) => isSameSettings(preset.settings, settings));
  const next = presets
    .slice(currentIndex + 1)
    .find((preset) => findPreset(preset.settings, presets) === preset);
  return next ?? presets[0] ?? BUILT_IN_PRESETS.original;
}

function isSameSettings(first: EffectSettings, second: EffectSettings): boolean {
  return JSON.stringify(normalizeSettings(first)) === JSON.stringify(normalizeSettings(second));
}
