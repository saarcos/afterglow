export interface EffectSettings {
  playbackRate: number;
  keepPitch: boolean;
  bass: { gainDb: number; frequencyHz: number };
  reverb: {
    mix: number;
    tailSeconds: number;
    preDelaySeconds: number;
    brightnessHz: number;
  };
}

export const SLOWED_REVERB: EffectSettings = {
  playbackRate: 0.85,
  keepPitch: false,
  bass: { gainDb: 6, frequencyHz: 110 },
  reverb: { mix: 0.35, tailSeconds: 2.8, preDelaySeconds: 0.025, brightnessHz: 5000 },
};
