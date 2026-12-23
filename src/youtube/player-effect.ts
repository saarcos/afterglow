import { EffectEngine } from "@/audio/effect-engine";
import { EFFECT_PARAMETERS, type EffectSettings } from "@/core/effect-settings";
import { readPlayerState, type PlayerState } from "@/youtube/player-video";

interface ChosenSpeed {
  readonly playbackRate: number;
  readonly videoId: string | null;
}

const NORMAL_RATE = EFFECT_PARAMETERS.playbackRate.neutral;

export class PlayerEffect {
  #settings: EffectSettings;
  readonly #context = new AudioContext({ latencyHint: "interactive" });
  readonly #engine: EffectEngine;
  readonly #sources = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();
  #enabled = false;
  #originalRate = NORMAL_RATE;
  #originalRatePending = false;
  #chosenSpeed: ChosenSpeed | undefined;
  #loadedVideo: HTMLVideoElement | undefined;
  #isAd = false;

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
    if (settings.playbackRate !== this.#settings.playbackRate) this.#chosenSpeed = undefined;
    this.#settings = settings;
    this.#engine.update(settings);
    if (video) this.#apply(video);
  }

  async handlePlaying(video: HTMLVideoElement): Promise<void> {
    this.#loadedVideo = video;
    if (!this.#enabled && !this.#sources.has(video)) return;
    await this.#connect(video);
    this.#apply(video);
  }

  handleSourceChange(video: HTMLVideoElement): void {
    if (this.#loadedVideo === video) this.#loadedVideo = undefined;
  }

  handleStateChange(video: HTMLVideoElement): void {
    if (readPlayerState(video).isAd !== this.#isAd) this.#loadedVideo = undefined;
    this.#apply(video);
  }

  handleRateChange(video: HTMLVideoElement): void {
    if (!this.#enabled) return;
    const state = readPlayerState(video);
    if (state.isAd) return;
    if (this.#loadedVideo === video && video.playbackRate !== this.#rateFor(state)) {
      this.#chosenSpeed =
        video.playbackRate === this.#defaultRateFor(state)
          ? undefined
          : { playbackRate: video.playbackRate, videoId: state.videoId };
    }
    this.#apply(video);
  }

  async #enable(video: HTMLVideoElement): Promise<void> {
    this.#enabled = true;
    this.#originalRate = video.playbackRate;
    this.#originalRatePending = false;
    this.#chosenSpeed = undefined;
    try {
      await this.#connect(video);
    } catch (error) {
      this.#enabled = false;
      throw error;
    }
    if (video.readyState >= HTMLMediaElement.HAVE_METADATA) this.#loadedVideo = video;
    this.#apply(video);
  }

  #disable(video: HTMLVideoElement): void {
    const chosen = this.#chosenSpeedFor(readPlayerState(video));
    this.#originalRate = chosen?.playbackRate ?? this.#originalRate;
    this.#originalRatePending = true;
    this.#enabled = false;
    this.#apply(video);
  }

  #apply(video: HTMLVideoElement): void {
    const state = readPlayerState(video);
    this.#isAd = state.isAd;
    this.#engine.setEnabled(this.#enabled && !state.isAd);
    if (this.#enabled) {
      const keepsPitch = state.isAd || this.#settings.keepPitch;
      setSpeed(video, this.#rateFor(state), keepsPitch);
    } else if (this.#originalRatePending && !state.isAd) {
      this.#originalRatePending = false;
      setSpeed(video, this.#originalRate, true);
    }
  }

  #rateFor(state: PlayerState): number {
    if (state.isAd) return NORMAL_RATE;
    return this.#chosenSpeedFor(state)?.playbackRate ?? this.#defaultRateFor(state);
  }

  #defaultRateFor(state: PlayerState): number {
    return state.isLive ? NORMAL_RATE : this.#settings.playbackRate;
  }

  #chosenSpeedFor(state: PlayerState): ChosenSpeed | undefined {
    const chosen = this.#chosenSpeed;
    const isSameVideo = state.isAd || !state.videoId || state.videoId === chosen?.videoId;
    return isSameVideo ? chosen : undefined;
  }

  async #connect(video: HTMLVideoElement): Promise<void> {
    await this.#context.resume();
    if (!this.#enabled || this.#sources.has(video)) return;
    const source = this.#context.createMediaElementSource(video);
    source.connect(this.#engine.input);
    this.#sources.set(video, source);
  }
}

function setSpeed(video: HTMLVideoElement, playbackRate: number, keepsPitch: boolean): void {
  video.preservesPitch = keepsPitch;
  if (video.playbackRate !== playbackRate) video.playbackRate = playbackRate;
}
