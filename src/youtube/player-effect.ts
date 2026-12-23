import { EffectEngine } from "@/audio/effect-engine";
import type { EffectSettings } from "@/core/effect-settings";

export class PlayerEffect {
  #settings: EffectSettings;
  readonly #context = new AudioContext({ latencyHint: "interactive" });
  readonly #engine: EffectEngine;
  readonly #sources = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();
  #enabled = false;
  #originalRate = 1;

  constructor(settings: EffectSettings) {
    this.#settings = settings;
    this.#engine = new EffectEngine(this.#context, settings);
  }

  get isEnabled(): boolean {
    return this.#enabled;
  }

  async toggle(video: HTMLVideoElement): Promise<boolean> {
    if (this.#enabled) {
      this.#disable(video);
    } else {
      await this.#enable(video);
    }
    return this.#enabled;
  }

  update(settings: EffectSettings, video: HTMLVideoElement | null): void {
    this.#settings = settings;
    this.#engine.update(settings);
    if (video) this.applySpeed(video);
  }

  async follow(video: HTMLVideoElement): Promise<void> {
    if (!this.#enabled && !this.#sources.has(video)) return;
    await this.#context.resume();
    if (!this.#enabled) return;
    this.#capture(video);
    this.applySpeed(video);
  }

  applySpeed(video: HTMLVideoElement): void {
    if (!this.#enabled) return;
    video.preservesPitch = this.#settings.keepPitch;
    if (video.playbackRate !== this.#settings.playbackRate) {
      video.playbackRate = this.#settings.playbackRate;
    }
  }

  async #enable(video: HTMLVideoElement): Promise<void> {
    this.#enabled = true;
    this.#originalRate = video.playbackRate;
    try {
      await this.follow(video);
    } catch (error) {
      this.#enabled = false;
      throw error;
    }
    this.#engine.setEnabled(this.#enabled);
  }

  #disable(video: HTMLVideoElement): void {
    this.#enabled = false;
    this.#engine.setEnabled(false);
    video.preservesPitch = true;
    video.playbackRate = this.#originalRate;
  }

  #capture(video: HTMLVideoElement): void {
    if (this.#sources.has(video)) return;
    const source = this.#context.createMediaElementSource(video);
    source.connect(this.#engine.input);
    this.#sources.set(video, source);
  }
}
