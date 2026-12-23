import { decibelsToGain } from "@/audio/decibels";
import { connectLimiter } from "@/audio/limiter";
import { Reverb } from "@/audio/reverb";
import { Saturator } from "@/audio/saturator";
import type { EffectSettings } from "@/core/effect-settings";
import { isTrebleOpen } from "@/core/tone-curve";

const RAMP_TIME_CONSTANT = 0.015;
const FLAT_LOWPASS_Q_DB = 20 * Math.log10(Math.SQRT1_2);

export class EffectEngine {
  readonly input: GainNode;
  readonly #context: BaseAudioContext;
  readonly #original: GainNode;
  readonly #processed: GainNode;
  readonly #headroom: GainNode;
  readonly #bass: BiquadFilterNode;
  readonly #saturator: Saturator;
  readonly #treble: BiquadFilterNode;
  readonly #dry: GainNode;
  readonly #wet: GainNode;
  readonly #reverb: Reverb;
  readonly #outputGain: GainNode;

  constructor(context: BaseAudioContext, settings: EffectSettings) {
    const levels = calculateLevels(context, settings);
    this.#context = context;
    this.input = new GainNode(context);
    this.#original = new GainNode(context, { gain: 1 });
    this.#processed = new GainNode(context, { gain: 0 });
    this.#headroom = new GainNode(context, { gain: levels.headroom });
    this.#bass = new BiquadFilterNode(context, {
      type: "lowshelf",
      frequency: levels.bassFrequencyHz,
      gain: levels.bassGainDb,
    });
    this.#saturator = new Saturator(context, settings.saturation);
    this.#treble = new BiquadFilterNode(context, {
      type: "lowpass",
      frequency: levels.trebleCutoffHz,
      Q: FLAT_LOWPASS_Q_DB,
    });
    this.#dry = new GainNode(context, { gain: levels.dry });
    this.#wet = new GainNode(context, { gain: levels.wet });
    this.#reverb = new Reverb(context, settings.reverb);
    this.#outputGain = new GainNode(context, { gain: levels.output });

    this.input.connect(this.#original).connect(context.destination);
    this.input.connect(this.#headroom).connect(this.#bass).connect(this.#saturator.input);
    this.#saturator.output.connect(this.#treble);
    this.#treble.connect(this.#dry).connect(this.#outputGain);
    this.#treble.connect(this.#reverb.input);
    this.#reverb.output.connect(this.#wet).connect(this.#outputGain);
    connectLimiter(this.#outputGain).connect(this.#processed).connect(context.destination);
  }

  update(settings: EffectSettings): void {
    const levels = calculateLevels(this.#context, settings);
    this.#ramp(this.#headroom.gain, levels.headroom);
    this.#ramp(this.#bass.gain, levels.bassGainDb);
    this.#ramp(this.#bass.frequency, levels.bassFrequencyHz);
    this.#ramp(this.#treble.frequency, levels.trebleCutoffHz);
    this.#ramp(this.#dry.gain, levels.dry);
    this.#ramp(this.#wet.gain, levels.wet);
    this.#ramp(this.#outputGain.gain, levels.output);
    this.#saturator.update(settings.saturation);
    this.#reverb.update(settings.reverb);
  }

  setSourceVolume(volume: number): void {
    this.#saturator.setSourceVolume(volume);
  }

  setEnabled(enabled: boolean): void {
    this.#ramp(this.#original.gain, enabled ? 0 : 1);
    this.#ramp(this.#processed.gain, enabled ? 1 : 0);
  }

  #ramp(parameter: AudioParam, target: number): void {
    parameter.setTargetAtTime(target, this.#context.currentTime, RAMP_TIME_CONSTANT);
  }
}

function calculateLevels(context: BaseAudioContext, settings: EffectSettings) {
  const { bass, reverb, treble, outputGainDb } = settings;
  return {
    headroom: decibelsToGain(-bass.gainDb / 2),
    bassGainDb: bass.gainDb,
    bassFrequencyHz: bass.frequencyHz,
    trebleCutoffHz: isTrebleOpen(treble) ? context.sampleRate / 2 : treble.cutoffHz,
    dry: 1 - reverb.mix,
    wet: reverb.mix,
    output: decibelsToGain(outputGainDb),
  };
}
