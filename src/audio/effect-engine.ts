import type { EffectSettings } from "@/core/effect-settings";
import { createImpulseResponse } from "@/core/impulse-response";

const CROSSFADE_TIME_CONSTANT = 0.015;
const LIMITER_THRESHOLD_DB = -6;
const CHANNEL_SEEDS = [1, 2];

export class EffectEngine {
  readonly input: GainNode;
  readonly #context: BaseAudioContext;
  readonly #original: GainNode;
  readonly #processed: GainNode;

  constructor(context: BaseAudioContext, settings: EffectSettings) {
    this.#context = context;
    this.input = new GainNode(context);
    this.#original = new GainNode(context, { gain: 1 });
    this.#processed = new GainNode(context, { gain: 0 });

    const headroom = new GainNode(context, { gain: decibelsToGain(-settings.bass.gainDb / 2) });
    const bass = new BiquadFilterNode(context, {
      type: "lowshelf",
      frequency: settings.bass.frequencyHz,
      gain: settings.bass.gainDb,
    });
    const dry = new GainNode(context, { gain: 1 - settings.reverb.mix });
    const preDelay = new DelayNode(context, { delayTime: settings.reverb.preDelaySeconds });
    const reverb = new ConvolverNode(context, { buffer: createReverbBuffer(context, settings) });
    const wet = new GainNode(context, { gain: settings.reverb.mix });
    const limiter = new DynamicsCompressorNode(context, {
      threshold: LIMITER_THRESHOLD_DB,
      knee: 0,
      ratio: 20,
      attack: 0.002,
      release: 0.15,
    });

    this.input.connect(this.#original).connect(context.destination);
    this.input.connect(headroom).connect(bass);
    bass.connect(dry).connect(limiter);
    bass.connect(preDelay).connect(reverb).connect(wet).connect(limiter);
    limiter.connect(this.#processed).connect(context.destination);
  }

  setEnabled(enabled: boolean): void {
    const now = this.#context.currentTime;
    this.#original.gain.setTargetAtTime(enabled ? 0 : 1, now, CROSSFADE_TIME_CONSTANT);
    this.#processed.gain.setTargetAtTime(enabled ? 1 : 0, now, CROSSFADE_TIME_CONSTANT);
  }
}

function createReverbBuffer(context: BaseAudioContext, { reverb }: EffectSettings): AudioBuffer {
  const channels = CHANNEL_SEEDS.map((seed) =>
    createImpulseResponse({
      sampleRate: context.sampleRate,
      tailSeconds: reverb.tailSeconds,
      brightnessHz: reverb.brightnessHz,
      seed,
    }),
  );
  const buffer = new AudioBuffer({
    length: Math.max(...channels.map((channel) => channel.length)),
    numberOfChannels: channels.length,
    sampleRate: context.sampleRate,
  });
  channels.forEach((channel, index) => {
    buffer.copyToChannel(channel, index);
  });
  return buffer;
}

function decibelsToGain(decibels: number): number {
  return 10 ** (decibels / 20);
}
