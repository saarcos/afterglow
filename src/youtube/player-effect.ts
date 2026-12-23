import { EffectEngine } from "@/audio/effect-engine";
import { EFFECT_PARAMETERS, type EffectSettings } from "@/core/effect-settings";
import type { PageStatus } from "@/core/page-status";
import { readPlayerState, type PlayerState } from "@/youtube/player-video";
import { canStartAudio } from "@/youtube/user-gesture";

interface PlayerAudio {
  readonly context: AudioContext;
  readonly engine: EffectEngine;
}

interface ChosenSpeed {
  readonly playbackRate: number;
  readonly videoId: string | null;
}

const NORMAL_RATE = EFFECT_PARAMETERS.playbackRate.neutral;

export class PlayerEffect {
  #settings: EffectSettings;
  #audio: PlayerAudio | undefined;
  readonly #sources = new WeakMap<HTMLVideoElement, MediaElementAudioSourceNode>();
  readonly #rejected = new WeakSet<HTMLVideoElement>();
  #enabled = false;
  #applied = false;
  #originalRate = NORMAL_RATE;
  #originalRatePending = false;
  #chosenSpeed: ChosenSpeed | undefined;
  #loadedVideo: HTMLVideoElement | undefined;
  #isAd = false;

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

  async setEnabled(enabled: boolean, video: HTMLVideoElement): Promise<void> {
    this.#enabled = enabled;
    if (enabled) {
      await this.follow(video);
    } else {
      this.#restore(video);
    }
  }

  update(settings: EffectSettings, video: HTMLVideoElement | null): void {
    if (settings.playbackRate !== this.#settings.playbackRate) this.#chosenSpeed = undefined;
    this.#settings = settings;
    this.#audio?.engine.update(settings);
    if (video) this.#apply(video);
  }

  async follow(video: HTMLVideoElement): Promise<void> {
    if (!this.#enabled && !this.#sources.has(video)) return;
    if (!this.#audio && !canStartAudio(video)) return;
    const audio = (this.#audio ??= createAudio(this.#settings));
    await audio.context.resume();
    if (!this.#enabled || this.#rejected.has(video)) return;
    this.#capture(audio, video);
    this.#start(video);
  }

  async handlePlaying(video: HTMLVideoElement): Promise<void> {
    this.#loadedVideo = video;
    if (!this.#applied) this.#apply(video);
    await this.follow(video);
  }

  handleSourceChange(video: HTMLVideoElement): void {
    if (this.#loadedVideo === video) this.#loadedVideo = undefined;
  }

  handleStateChange(video: HTMLVideoElement): void {
    if (readPlayerState(video).isAd !== this.#isAd) this.#loadedVideo = undefined;
    this.#apply(video);
  }

  handleRateChange(video: HTMLVideoElement): void {
    if (!this.#applied) return;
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

  handleVolumeChange(video: HTMLVideoElement): void {
    if (this.#applied) this.#audio?.engine.setSourceVolume(video.volume);
  }

  #start(video: HTMLVideoElement): void {
    if (!this.#applied) {
      this.#applied = true;
      if (!this.#originalRatePending) this.#originalRate = video.playbackRate;
      this.#originalRatePending = false;
      this.#chosenSpeed = undefined;
      if (video.readyState >= HTMLMediaElement.HAVE_METADATA) this.#loadedVideo = video;
    }
    this.#apply(video);
  }

  #restore(video: HTMLVideoElement): void {
    if (!this.#applied) return;
    this.#applied = false;
    this.#audio?.engine.setEnabled(false);
    const chosen = this.#chosenSpeedFor(readPlayerState(video));
    this.#originalRate = chosen?.playbackRate ?? this.#originalRate;
    this.#originalRatePending = true;
    this.#apply(video);
  }

  #apply(video: HTMLVideoElement): void {
    const state = readPlayerState(video);
    this.#isAd = state.isAd;
    if (this.#applied) {
      this.#audio?.engine.setSourceVolume(video.volume);
      this.#audio?.engine.setEnabled(!state.isAd);
      setSpeed(video, this.#rateFor(state), state.isAd || this.#settings.keepPitch);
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

function setSpeed(video: HTMLVideoElement, playbackRate: number, keepsPitch: boolean): void {
  video.preservesPitch = keepsPitch;
  if (video.playbackRate !== playbackRate) video.playbackRate = playbackRate;
}
