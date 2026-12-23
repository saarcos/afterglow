import type { EffectSettings } from "@/core/effect-settings";
import type { PageStatus } from "@/core/page-status";
import { findNextPreset, listPresets, type Preset } from "@/core/presets";
import {
  loadCustomPresets,
  loadSettings,
  onCustomPresetsSaved,
  onSettingsSaved,
  saveSettings,
} from "@/platform/effect-storage";
import { answerPageRequests } from "@/platform/page-messages";
import { PlayerEffect } from "@/youtube/player-effect";
import {
  findPlayerVideo,
  onPlayerStateChange,
  onPlayerVideoEvent,
} from "@/youtube/player-video";
import { onShortcut } from "@/youtube/shortcut";
import { StatusNotice } from "@/youtube/status-notice";
import { onUserGesture } from "@/youtube/user-gesture";

const VIDEO_FAILURE = "Afterglow could not process this video";
const SAVE_FAILURE = "Afterglow could not save the change. Reload the page";
const LOAD_FAILURE = "Afterglow could not read its settings. Reload the page";
const STATUS_NOTICES: Record<PageStatus, string> = {
  "no-video": "Afterglow: open a video first",
  "needs-activation": "Afterglow: click the page to start",
  failed: VIDEO_FAILURE,
  off: "Afterglow: off",
  on: "Afterglow: on",
};

const notice = new StatusNotice();

function reportFailure(message: string): (error: unknown) => void {
  return (error) => {
    console.error(message, error);
    notice.show(message);
  };
}

function connectEffect(settings: EffectSettings, savedPresets: readonly Preset[]) {
  let customPresets = savedPresets;
  let hasOwnSettings = false;
  const effect = new PlayerEffect(settings);
  const readStatus = () => effect.readStatus(findPlayerVideo());

  const changeSettings = (changed: EffectSettings) => {
    hasOwnSettings = true;
    effect.update(changed, findPlayerVideo());
  };

  const switchEffect = async (enabled: boolean) => {
    const video = findPlayerVideo();
    if (!video) return;
    hasOwnSettings = true;
    await effect.setEnabled(enabled, video);
  };

  const toggle = () => {
    switchEffect(!effect.isEnabled)
      .then(() => {
        notice.show(STATUS_NOTICES[readStatus()]);
      })
      .catch(reportFailure(VIDEO_FAILURE));
  };

  const selectNextPreset = () => {
    const preset = findNextPreset(effect.settings, listPresets(customPresets));
    changeSettings(preset.settings);
    notice.show(`Afterglow: ${preset.name}${effect.isEnabled ? "" : " (off)"}`);
    saveSettings(preset.settings).catch(reportFailure(SAVE_FAILURE));
  };

  onSettingsSaved((saved) => {
    if (!hasOwnSettings) effect.update(saved, findPlayerVideo());
  });
  onCustomPresetsSaved((saved) => {
    customPresets = saved;
  });
  onUserGesture(() => {
    const video = findPlayerVideo();
    if (video && readStatus() === "needs-activation") {
      effect.follow(video).catch(reportFailure(VIDEO_FAILURE));
    }
  });
  onPlayerVideoEvent("playing", (video) => {
    effect.handlePlaying(video).catch(reportFailure(VIDEO_FAILURE));
  });
  onPlayerVideoEvent("emptied", (video) => {
    effect.handleSourceChange(video);
  });
  onPlayerVideoEvent("ratechange", (video) => {
    effect.handleRateChange(video);
  });
  onPlayerVideoEvent("volumechange", (video) => {
    effect.handleVolumeChange(video);
  });
  onPlayerStateChange((video) => {
    effect.handleStateChange(video);
  });

  return {
    readState: () => ({ status: readStatus(), settings: effect.settings }),
    changeSettings,
    switchEffect,
    toggle,
    selectNextPreset,
  };
}

const connected = Promise.all([loadSettings(), loadCustomPresets()]).then(
  ([settings, customPresets]) => connectEffect(settings, customPresets),
);

connected.catch(reportFailure(LOAD_FAILURE));
answerPageRequests(async (request) => {
  const { readState, changeSettings, switchEffect } = await connected;
  if (request.type === "switch-request") {
    await switchEffect(request.enabled).catch(reportFailure(VIDEO_FAILURE));
  }
  if (request.type === "settings-request") changeSettings(request.settings);
  return readState();
});
onShortcut("KeyA", () => {
  connected.then(({ toggle }) => {
    toggle();
  }).catch(reportFailure(LOAD_FAILURE));
});
onShortcut("KeyS", () => {
  connected.then(({ selectNextPreset }) => {
    selectNextPreset();
  }).catch(reportFailure(LOAD_FAILURE));
});
