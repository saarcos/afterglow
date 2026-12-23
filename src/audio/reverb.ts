import type { EffectSettings } from "@/core/effect-settings";
import { createImpulseResponse } from "@/core/impulse-response";

type RoomSettings = Omit<EffectSettings["reverb"], "mix">;

interface Room {
  readonly settings: RoomSettings;
  readonly preDelay: DelayNode;
  readonly level: GainNode;
}

const CROSSFADE_SECONDS = 0.4;
const CHANNEL_SEEDS = [1, 2];

export class Reverb {
  readonly input: GainNode;
  readonly output: GainNode;
  readonly #context: BaseAudioContext;
  #room: Room;
  #requested: RoomSettings;
  #crossfading = false;

  constructor(context: BaseAudioContext, settings: RoomSettings) {
    this.#context = context;
    this.input = new GainNode(context);
    this.output = new GainNode(context);
    this.#requested = settings;
    this.#room = this.#createRoom(settings, 1);
  }

  update(settings: RoomSettings): void {
    this.#requested = settings;
    if (!this.#crossfading && !isSameRoom(settings, this.#room.settings)) this.#crossfade();
  }

  #crossfade(): void {
    this.#crossfading = true;
    const previous = this.#room;
    const next = this.#createRoom(this.#requested, 0);
    this.#room = next;

    const start = this.#context.currentTime;
    const end = start + CROSSFADE_SECONDS;
    previous.level.gain.setValueAtTime(1, start).linearRampToValueAtTime(0, end);
    next.level.gain.setValueAtTime(0, start).linearRampToValueAtTime(1, end);

    const timer = new ConstantSourceNode(this.#context, { offset: 0 });
    timer.connect(this.output);
    timer.addEventListener("ended", () => {
      timer.disconnect();
      this.input.disconnect(previous.preDelay);
      previous.level.disconnect();
      this.#crossfading = false;
      this.update(this.#requested);
    });
    timer.start(start);
    timer.stop(end);
  }

  #createRoom(settings: RoomSettings, gain: number): Room {
    const preDelay = new DelayNode(this.#context, { delayTime: settings.preDelaySeconds });
    const convolver = new ConvolverNode(this.#context, {
      buffer: createRoomBuffer(this.#context, settings),
    });
    const level = new GainNode(this.#context, { gain });
    this.input.connect(preDelay).connect(convolver).connect(level).connect(this.output);
    return { settings, preDelay, level };
  }
}

function isSameRoom(first: RoomSettings, second: RoomSettings): boolean {
  return (
    first.tailSeconds === second.tailSeconds &&
    first.preDelaySeconds === second.preDelaySeconds &&
    first.brightnessHz === second.brightnessHz
  );
}

function createRoomBuffer(context: BaseAudioContext, settings: RoomSettings): AudioBuffer {
  const channels = CHANNEL_SEEDS.map((seed) =>
    createImpulseResponse({
      sampleRate: context.sampleRate,
      tailSeconds: settings.tailSeconds,
      brightnessHz: settings.brightnessHz,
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
