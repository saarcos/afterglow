import { decibelsToGain } from "@/audio/decibels";

const RAMP_TIME_CONSTANT = 0.015;
const MAX_DRIVE_DB = 36;
const MAX_CEILING_DROP_DB = 9;
const LOWEST_SOURCE_VOLUME = 0.01;
const HARD_CLIP_CURVE = [-1, 1];

export class Saturator {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly #context: BaseAudioContext;
  readonly #clean: GainNode;
  readonly #drive: GainNode;
  readonly #ceiling: GainNode;
  #amount: number;
  #sourceVolume = 1;

  constructor(context: BaseAudioContext, amount: number) {
    this.#context = context;
    this.#amount = amount;
    const levels = this.#calculateLevels();
    this.input = new GainNode(context);
    this.output = new GainNode(context);
    this.#clean = new GainNode(context, { gain: levels.clean });
    this.#drive = new GainNode(context, { gain: levels.drive });
    this.#ceiling = new GainNode(context, { gain: levels.ceiling });
    const clipper = new WaveShaperNode(context, { curve: HARD_CLIP_CURVE });

    this.input.connect(this.#clean).connect(this.output);
    this.input.connect(this.#drive).connect(clipper).connect(this.#ceiling).connect(this.output);
  }

  update(amount: number): void {
    this.#amount = amount;
    this.#rampLevels();
  }

  setSourceVolume(volume: number): void {
    this.#sourceVolume = Math.max(LOWEST_SOURCE_VOLUME, volume);
    this.#rampLevels();
  }

  #rampLevels(): void {
    const levels = this.#calculateLevels();
    this.#ramp(this.#clean.gain, levels.clean);
    this.#ramp(this.#drive.gain, levels.drive);
    this.#ramp(this.#ceiling.gain, levels.ceiling);
  }

  #ramp(parameter: AudioParam, target: number): void {
    parameter.setTargetAtTime(target, this.#context.currentTime, RAMP_TIME_CONSTANT);
  }

  #calculateLevels() {
    const isActive = this.#amount > 0;
    return {
      clean: isActive ? 0 : 1,
      drive: decibelsToGain(this.#amount * MAX_DRIVE_DB) / this.#sourceVolume,
      ceiling: isActive
        ? decibelsToGain(-this.#amount * MAX_CEILING_DROP_DB) * this.#sourceVolume
        : 0,
    };
  }
}
