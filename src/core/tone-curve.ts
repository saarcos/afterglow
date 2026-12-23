import { EFFECT_PARAMETERS, type EffectSettings } from "@/core/effect-settings";

type ToneSettings = Pick<EffectSettings, "bass" | "treble">;

export function isTrebleOpen({ cutoffHz }: EffectSettings["treble"]): boolean {
  return cutoffHz >= EFFECT_PARAMETERS.treble.cutoffHz.neutral;
}

export function calculateToneGainDb(
  { bass, treble }: ToneSettings,
  frequencyHz: number,
): number {
  const bassGainDb = calculateLowShelfGainDb(bass.gainDb, frequencyHz / bass.frequencyHz);
  return isTrebleOpen(treble)
    ? bassGainDb
    : bassGainDb + calculateLowPassGainDb(frequencyHz / treble.cutoffHz);
}

function calculateLowShelfGainDb(gainDb: number, frequencyRatio: number): number {
  const amplitude = 10 ** (gainDb / 40);
  const ratio = frequencyRatio ** 4;
  return 10 * Math.log10((amplitude ** 2 * (amplitude ** 2 + ratio)) / (1 + amplitude ** 2 * ratio));
}

function calculateLowPassGainDb(frequencyRatio: number): number {
  return -10 * Math.log10(1 + frequencyRatio ** 4);
}
