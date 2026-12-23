export interface EffectSettings {
  readonly playbackRate: number;
  readonly keepPitch: boolean;
  readonly bass: { readonly gainDb: number; readonly frequencyHz: number };
  readonly saturation: number;
  readonly reverb: {
    readonly mix: number;
    readonly tailSeconds: number;
    readonly preDelaySeconds: number;
    readonly brightnessHz: number;
  };
  readonly treble: { readonly cutoffHz: number };
  readonly outputGainDb: number;
}

interface ParameterRange {
  readonly min: number;
  readonly max: number;
  readonly neutral: number;
}

export interface LinearParameter extends ParameterRange {
  readonly unit: "x" | "dB" | "s" | "ratio";
  readonly step: number;
}

export interface FrequencyParameter extends ParameterRange {
  readonly unit: "Hz";
}

export type NumericParameter = LinearParameter | FrequencyParameter;

type NumericParameters<Settings> = {
  readonly [Key in keyof Settings as Settings[Key] extends boolean
    ? never
    : Key]: Settings[Key] extends number ? NumericParameter : NumericParameters<Settings[Key]>;
};

export const EFFECT_PARAMETERS: NumericParameters<EffectSettings> = {
  playbackRate: { unit: "x", min: 0.5, max: 1.5, neutral: 1, step: 0.01 },
  bass: {
    gainDb: { unit: "dB", min: 0, max: 18, neutral: 0, step: 0.1 },
    frequencyHz: { unit: "Hz", min: 60, max: 200, neutral: 110 },
  },
  saturation: { unit: "ratio", min: 0, max: 1, neutral: 0, step: 0.01 },
  reverb: {
    mix: { unit: "ratio", min: 0, max: 1, neutral: 0, step: 0.01 },
    tailSeconds: { unit: "s", min: 0.5, max: 6, neutral: 2.8, step: 0.1 },
    preDelaySeconds: { unit: "s", min: 0, max: 0.1, neutral: 0.025, step: 0.001 },
    brightnessHz: { unit: "Hz", min: 1000, max: 12_000, neutral: 5000 },
  },
  treble: { cutoffHz: { unit: "Hz", min: 500, max: 20_000, neutral: 20_000 } },
  outputGainDb: { unit: "dB", min: -24, max: 6, neutral: 0, step: 0.1 },
};

export const NEUTRAL_SETTINGS: EffectSettings = normalizeSettings(undefined);

export function normalizeSettings(saved: unknown): EffectSettings {
  const settings = toRecord(saved);
  const bass = toRecord(settings["bass"]);
  const reverb = toRecord(settings["reverb"]);
  const treble = toRecord(settings["treble"]);
  const parameters = EFFECT_PARAMETERS;

  return {
    playbackRate: toNumber(settings["playbackRate"], parameters.playbackRate),
    keepPitch: settings["keepPitch"] === true,
    bass: {
      gainDb: toNumber(bass["gainDb"], parameters.bass.gainDb),
      frequencyHz: toNumber(bass["frequencyHz"], parameters.bass.frequencyHz),
    },
    saturation: toNumber(settings["saturation"], parameters.saturation),
    reverb: {
      mix: toNumber(reverb["mix"], parameters.reverb.mix),
      tailSeconds: toNumber(reverb["tailSeconds"], parameters.reverb.tailSeconds),
      preDelaySeconds: toNumber(reverb["preDelaySeconds"], parameters.reverb.preDelaySeconds),
      brightnessHz: toNumber(reverb["brightnessHz"], parameters.reverb.brightnessHz),
    },
    treble: { cutoffHz: toNumber(treble["cutoffHz"], parameters.treble.cutoffHz) },
    outputGainDb: toNumber(settings["outputGainDb"], parameters.outputGainDb),
  };
}

function toRecord(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null ? { ...value } : {};
}

function toNumber(value: unknown, { min, max, neutral }: NumericParameter): number {
  if (typeof value !== "number" || Number.isNaN(value)) return neutral;
  return Math.min(max, Math.max(min, value));
}
