import { useState } from "react";
import { createRoot } from "react-dom/client";
import { deletePreset, renamePreset, storePreset } from "@/core/custom-presets";
import type { EffectSettings } from "@/core/effect-settings";
import type { PageStatus } from "@/core/page-status";
import { findPreset, listPresets, type Preset } from "@/core/presets";
import {
  loadCustomPresets,
  loadSettings,
  saveCustomPresets,
  saveSettings,
} from "@/platform/effect-storage";
import { sendToActivePage } from "@/platform/page-messages";
import { CustomPresets } from "@/ui/custom-presets";
import { EffectControls } from "@/ui/effect-controls";
import { EffectSwitch } from "@/ui/effect-switch";
import { PresetPicker } from "@/ui/preset-picker";

const STATUS_TEXT: Record<PageStatus, string> = {
  "no-video": "Open a video to use Afterglow.",
  "needs-activation": "Click anywhere on the page to start the effect.",
  failed: "Afterglow could not process this video.",
  off: "The effect is off.",
  on: "The effect is on.",
};
const UNREACHABLE_TEXT = "Open a YouTube video. If it is already open, reload the page.";
const START_FAILURE = "Afterglow could not start. Close the popup and open it again.";
const SAVE_FAILURE = "Afterglow could not save the change. Close the popup and open it again.";
const SWITCH_FAILURE = "Afterglow could not reach the page. Reload it.";

interface PopupProps {
  readonly initialSettings: EffectSettings;
  readonly initialCustomPresets: readonly Preset[];
  readonly initialStatus: PageStatus | undefined;
}

function Popup({ initialSettings, initialCustomPresets, initialStatus }: PopupProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [customPresets, setCustomPresets] = useState(initialCustomPresets);
  const [status, setStatus] = useState(initialStatus);
  const [failure, setFailure] = useState<string>();

  const reportFailure = (message: string) => (error: unknown) => {
    console.error(message, error);
    setFailure(message);
  };
  const changeSettings = (changed: EffectSettings) => {
    setSettings(changed);
    saveSettings(changed).catch(reportFailure(SAVE_FAILURE));
  };
  const changeCustomPresets = (changed: readonly Preset[]) => {
    setCustomPresets(changed);
    saveCustomPresets(changed).catch(reportFailure(SAVE_FAILURE));
  };
  const switchEffect = (enabled: boolean) => {
    sendToActivePage({ type: "switch-request", enabled })
      .then(setStatus)
      .catch(reportFailure(SWITCH_FAILURE));
  };
  const selected = findPreset(settings, listPresets(customPresets));
  const hasVideo = status !== undefined && status !== "no-video";

  return (
    <>
      <EffectSwitch
        enabled={hasVideo && status !== "off"}
        disabled={!hasVideo}
        onChange={switchEffect}
      />
      <p role="status">{status ? STATUS_TEXT[status] : UNREACHABLE_TEXT}</p>
      {failure && <p role="alert">{failure}</p>}
      <PresetPicker selected={selected} onSelect={changeSettings} />
      <CustomPresets
        presets={customPresets}
        selected={selected}
        onSelect={changeSettings}
        onSave={(name) => {
          changeCustomPresets(storePreset(customPresets, { name, settings }));
        }}
        onRename={(preset, name) => {
          changeCustomPresets(renamePreset(customPresets, preset, name));
        }}
        onDelete={(preset) => {
          changeCustomPresets(deletePreset(customPresets, preset));
        }}
      />
      <EffectControls settings={settings} onChange={changeSettings} />
      <p>On the page, Alt+A turns the effect on or off and Alt+S changes the preset.</p>
    </>
  );
}

const container = document.createElement("main");
document.body.append(container);
const root = createRoot(container);

Promise.all([
  loadSettings(),
  loadCustomPresets(),
  sendToActivePage({ type: "status-request" }),
])
  .then(([settings, customPresets, status]) => {
    root.render(
      <Popup
        initialSettings={settings}
        initialCustomPresets={customPresets}
        initialStatus={status}
      />,
    );
  })
  .catch((error: unknown) => {
    console.error(START_FAILURE, error);
    root.render(<p role="alert">{START_FAILURE}</p>);
  });
