import { EffectEngine } from "@/audio/effect-engine";
import type { EffectSettings } from "@/core/effect-settings";
import type { PageStatus } from "@/core/page-status";
import { canStartAudio } from "@/youtube/user-gesture";

interface PlayerAudio {
  readonly context: AudioContext;
  readonly engine: EffectEngine;
}

export class PlayerEffect {
  #settings: EffectSettings;
  #audio: PlayerAudio | undefined;
  readonly #sources = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();
  readonly #rejected = new WeakSet<HTMLVideoElement>();
  #enabled = false;
  #applied = false;
  #originalRate = 1;

  constructor(settings: EffectSettings) {
    this.#settings = settings;
  }

  get settings(): EffectSettings {
    return this.#settings;
  }

  get isEnabled(): boolean {
    return this.#enabled;
  }

  readStatus(video: HTMLVideoElement | null): PageStatus {
    if (!video) return "no-video";
    if (!this.#enabled) return "off";
    if (this.#rejected.has(video)) return "failed";
    return this.#applied ? "on" : "needs-activation";
  }

  async setEnabled(enabled: boolean, video: HTMLVideoElement | null): Promise<void> {
    this.#enabled = enabled;
    if (!enabled) {
      this.#restore(video);
    } else if (video) {
      await this.follow(video);
    }
  }

  update(settings: EffectSettings, video: HTMLVideoElement | null): void {
    this.#settings = settings;
    this.#audio?.engine.update(settings);
    if (video) this.applySpeed(video);
  }

  async follow(video: HTMLVideoElement): Promise<void> {
    if (!this.#enabled && !this.#sources.has(video)) return;
    if (!this.#audio && !canStartAudio(video)) return;
    const audio = (this.#audio ??= createAudio(this.#settings));
    await audio.context.resume();
    if (!this.#enabled || this.#rejected.has(video)) return;
    this.#capture(audio, video);
    this.#apply(audio, video);
  }

  applySpeed(video: HTMLVideoElement): void {
    if (!this.#applied) return;
    video.preservesPitch = this.#settings.keepPitch;
    if (video.playbackRate !== this.#settings.playbackRate) {
      video.playbackRate = this.#settings.playbackRate;
    }
  }

  #apply(audio: PlayerAudio, video: HTMLVideoElement): void {
    if (!this.#applied) {
      this.#applied = true;
      this.#originalRate = video.playbackRate;
      audio.engine.setEnabled(true);
    }
    this.applySpeed(video);
  }

  #restore(video: HTMLVideoElement | null): void {
    if (!this.#applied) return;
    this.#applied = false;
    this.#audio?.engine.setEnabled(false);
    if (!video) return;
    video.preservesPitch = true;
    video.playbackRate = this.#originalRate;
  }

  #capture({ context, engine }: PlayerAudio, video: HTMLVideoElement): void {
    if (this.#sources.has(video)) return;
    try {
      const source = context.createMediaElementSource(video);
      source.connect(engine.input);
      this.#sources.set(video, source);
    } catch (error) {
      this.#rejected.add(video);
      throw error;
    }
  }
}

function createAudio(settings: EffectSettings): PlayerAudio {
  const context = new AudioContext({ latencyHint: "interactive" });
  return { context, engine: new EffectEngine(context, settings) };
}
