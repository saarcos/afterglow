import { NEUTRAL_SETTINGS, type EffectSettings } from "@/core/effect-settings";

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
    },
  },
} satisfies Record<string, Preset>;
