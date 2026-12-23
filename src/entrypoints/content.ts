import { SLOWED_REVERB } from "@/core/effect-settings";
import { PlayerEffect } from "@/youtube/player-effect";
import { findPlayerVideo, onPlayerVideoEvent } from "@/youtube/player-video";
import { StatusNotice } from "@/youtube/status-notice";
import { onToggleShortcut } from "@/youtube/toggle-shortcut";

const notice = new StatusNotice();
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
  effect ??= new PlayerEffect(SLOWED_REVERB);
  const enabled = await effect.toggle(video);
  notice.show(enabled ? "Afterglow: on" : "Afterglow: off");
}

onToggleShortcut(() => {
  toggle().catch(reportFailure);
});
onPlayerVideoEvent("playing", (video) => {
  effect?.follow(video).catch(reportFailure);
});
onPlayerVideoEvent("ratechange", (video) => {
  effect?.applySpeed(video);
});
