import { BUILT_IN_PRESETS, type Preset } from "@/core/presets";
import { PlayerEffect } from "@/youtube/player-effect";
import {
  findPlayerVideo,
  onPlayerStateChange,
  onPlayerVideoEvent,
} from "@/youtube/player-video";
import { onShortcut } from "@/youtube/shortcut";
import { StatusNotice } from "@/youtube/status-notice";

const PRESETS: readonly Preset[] = Object.values(BUILT_IN_PRESETS);
const notice = new StatusNotice();
let preset: Preset = BUILT_IN_PRESETS.slowedReverb;
let effect: PlayerEffect | undefined;

function reportFailure(error: unknown): void {
  console.error("Afterglow could not process this video", error);
  notice.show("Afterglow could not process this video");
}

async function toggle(): Promise<void> {
  const video = findPlayerVideo();
  if (!video) {
    notice.show("Afterglow: open a video first");
    return;
  }
  effect ??= new PlayerEffect(preset.settings);
  const enabled = await effect.toggle(video);
  notice.show(enabled ? "Afterglow: on" : "Afterglow: off");
}

function selectNextPreset(): void {
  preset = PRESETS[(PRESETS.indexOf(preset) + 1) % PRESETS.length] ?? preset;
  effect?.update(preset.settings, findPlayerVideo());
  notice.show(`Afterglow: ${preset.name}${effect?.isEnabled ? "" : " (off)"}`);
}

onShortcut("KeyA", () => {
  toggle().catch(reportFailure);
});
onShortcut("KeyS", selectNextPreset);
onPlayerVideoEvent("playing", (video) => {
  effect?.handlePlaying(video).catch(reportFailure);
});
onPlayerVideoEvent("emptied", (video) => {
  effect?.handleSourceChange(video);
});
onPlayerVideoEvent("ratechange", (video) => {
  effect?.handleRateChange(video);
});
onPlayerStateChange((video) => {
  effect?.handleStateChange(video);
});
