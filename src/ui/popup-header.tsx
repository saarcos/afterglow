import type { EffectSettings } from "@/core/effect-settings";
import { EffectSwitch } from "@/ui/effect-switch";
import { LandscapeScene } from "@/ui/landscape-scene";

const OFF_HINT = "Effect off: you hear the original song.";

interface PopupHeaderProps {
  readonly settings: EffectSettings;
  readonly enabled: boolean;
  readonly hasVideo: boolean;
  readonly status: string;
  readonly isStatusProblem: boolean;
  readonly presetName: string;
  readonly controlHint: string;
  readonly onSwitch: (enabled: boolean) => void;
}

export function PopupHeader({
  settings,
  enabled,
  hasVideo,
  status,
  isStatusProblem,
  presetName,
  controlHint,
  onSwitch,
}: PopupHeaderProps) {
  return (
    <header className={enabled ? "header day" : "header night"}>
      <LandscapeScene settings={settings} enabled={enabled} />
      <h1>Afterglow</h1>
      <p role="status" className={isStatusProblem ? "header-hint" : "header-status"}>
        {status}
      </p>
      <EffectSwitch enabled={enabled} disabled={!hasVideo} onChange={onSwitch} />
      <p className="header-preset">{presetName}</p>
      {!isStatusProblem && (
        <p className="header-hint">{enabled ? controlHint : OFF_HINT}</p>
      )}
    </header>
  );
}
