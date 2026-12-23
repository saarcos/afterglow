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
      bass: { gainDb: 12, frequencyHz: 100 },
      outputGainDb: 3.4,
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

export const PRESETS: readonly Preset[] = Object.values(BUILT_IN_PRESETS);

export function findPreset(settings: EffectSettings): Preset | undefined {
  return PRESETS.find((preset) => isSameSettings(preset.settings, settings));
}

export function findNextPreset(settings: EffectSettings): Preset {
  const current = findPreset(settings);
  const next = current ? PRESETS.indexOf(current) + 1 : 0;
  return PRESETS[next % PRESETS.length] ?? BUILT_IN_PRESETS.original;
}

function isSameSettings(first: EffectSettings, second: EffectSettings): boolean {
  return JSON.stringify(normalizeSettings(first)) === JSON.stringify(normalizeSettings(second));
}
