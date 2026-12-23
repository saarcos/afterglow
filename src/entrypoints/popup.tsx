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
import { CONTROL_HINTS, type ControlName } from "@/ui/control-hints";
import { EffectControls } from "@/ui/effect-controls";
import { PopupHeader } from "@/ui/popup-header";
import { PresetBar } from "@/ui/preset-bar";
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
const SAVE_FAILURE = "Could not save the change. Close the popup and open it again.";
const SHORTCUTS = "On the page: Alt+A turns it on or off, Alt+S changes the preset.";
const UNSAVED_NAME = "Your own mix";
const PAGE_FAILURE = "Afterglow could not reach the page. Reload it.";

interface PopupProps {
  readonly initialSettings: EffectSettings;
  readonly initialCustomPresets: readonly Preset[];
  readonly initialStatus: PageStatus | undefined;
}

function Popup({ initialSettings, initialCustomPresets, initialStatus }: PopupProps) {
  const [settings, setSettings] = useState(initialSettings);
  const [customPresets, setCustomPresets] = useState(initialCustomPresets);
  const [status, setStatus] = useState(initialStatus);
  const [pointedControl, setPointedControl] = useState<ControlName>("reverb");
  const [failure, setFailure] = useState<string>();

  const reportFailure = (message: string) => (error: unknown) => {
    console.error(message, error);
    setFailure(message);
  };
  const changeSettings = (changed: EffectSettings) => {
    setSettings(changed);
    sendToActivePage({ type: "settings-request", settings: changed }).catch(
      reportFailure(PAGE_FAILURE),
    );
    saveSettings(changed).catch(reportFailure(SAVE_FAILURE));
  };
  const changeCustomPresets = (changed: readonly Preset[]) => {
    setCustomPresets(changed);
    saveCustomPresets(changed).catch(reportFailure(SAVE_FAILURE));
  };
  const switchEffect = (enabled: boolean) => {
    sendToActivePage({ type: "switch-request", enabled })
      .then((state) => {
        setStatus(state?.status);
      })
      .catch(reportFailure(PAGE_FAILURE));
  };
  const selected = findPreset(settings, listPresets(customPresets));
  const hasVideo = status !== undefined && status !== "no-video";

  return (
    <>
      <PopupHeader
        settings={settings}
        enabled={hasVideo && status !== "off"}
        hasVideo={hasVideo}
        status={status ? STATUS_TEXT[status] : UNREACHABLE_TEXT}
        isStatusProblem={status !== "on" && status !== "off"}
        presetName={selected?.name ?? UNSAVED_NAME}
        controlHint={CONTROL_HINTS[pointedControl]}
        onSwitch={switchEffect}
      />
      <PresetPicker
        label="Presets"
        className="built-in-presets"
        presets={listPresets([])}
        selected={selected}
        onSelect={changeSettings}
      />
      {customPresets.length > 0 && (
        <PresetPicker
          label="Your presets"
          className="custom-presets"
          presets={customPresets}
          selected={selected}
          onSelect={changeSettings}
        />
      )}
      <PresetBar
        customPresets={customPresets}
        selected={selected}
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
      <EffectControls
        settings={settings}
        onChange={changeSettings}
        onPoint={setPointedControl}
      />
      {failure ? <p role="alert">{failure}</p> : <p className="shortcuts">{SHORTCUTS}</p>}
    </>
  );
}

const container = document.createElement("main");
document.body.append(container);
const root = createRoot(container);

Promise.all([
  loadSettings(),
  loadCustomPresets(),
  sendToActivePage({ type: "state-request" }),
])
  .then(([savedSettings, customPresets, state]) => {
    root.render(
      <Popup
        initialSettings={state?.settings ?? savedSettings}
        initialCustomPresets={customPresets}
        initialStatus={state?.status}
      />,
    );
  })
  .catch((error: unknown) => {
    console.error(START_FAILURE, error);
    root.render(<p role="alert">{START_FAILURE}</p>);
  });
