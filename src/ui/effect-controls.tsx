import { EFFECT_PARAMETERS, type EffectSettings } from "@/core/effect-settings";
import { ParameterSlider } from "@/ui/parameter-slider";

interface EffectControlsProps {
  readonly settings: EffectSettings;
  readonly onChange: (settings: EffectSettings) => void;
}

export function EffectControls({ settings, onChange }: EffectControlsProps) {
  const { bass, reverb, treble } = settings;
  const changeBass = (change: Partial<EffectSettings["bass"]>) => {
    onChange({ ...settings, bass: { ...bass, ...change } });
  };
  const changeReverb = (change: Partial<EffectSettings["reverb"]>) => {
    onChange({ ...settings, reverb: { ...reverb, ...change } });
  };
  const isBassNeutral = bass.gainDb === EFFECT_PARAMETERS.bass.gainDb.neutral;
  const isReverbNeutral = reverb.mix === EFFECT_PARAMETERS.reverb.mix.neutral;

  return (
    <>
      <fieldset>
        <legend>Speed</legend>
        <ParameterSlider
          label="Speed"
          parameter={EFFECT_PARAMETERS.playbackRate}
          value={settings.playbackRate}
          onChange={(playbackRate) => {
            onChange({ ...settings, playbackRate });
          }}
        />
        <label>
          <input
            type="checkbox"
            checked={settings.keepPitch}
            onChange={({ target }) => {
              onChange({ ...settings, keepPitch: target.checked });
            }}
          />
          Keep original pitch
        </label>
      </fieldset>
      <fieldset>
        <legend>Bass</legend>
        <ParameterSlider
          label="Boost"
          parameter={EFFECT_PARAMETERS.bass.gainDb}
          value={bass.gainDb}
          onChange={(gainDb) => {
            changeBass({ gainDb });
          }}
        />
        <ParameterSlider
          label="Below"
          parameter={EFFECT_PARAMETERS.bass.frequencyHz}
          value={bass.frequencyHz}
          disabled={isBassNeutral}
          onChange={(frequencyHz) => {
            changeBass({ frequencyHz });
          }}
        />
      </fieldset>
      <fieldset>
        <legend>Reverb</legend>
        <ParameterSlider
          label="Mix"
          parameter={EFFECT_PARAMETERS.reverb.mix}
          value={reverb.mix}
          onChange={(mix) => {
            changeReverb({ mix });
          }}
        />
        <ParameterSlider
          label="Tail"
          parameter={EFFECT_PARAMETERS.reverb.tailSeconds}
          value={reverb.tailSeconds}
          disabled={isReverbNeutral}
          onChange={(tailSeconds) => {
            changeReverb({ tailSeconds });
          }}
        />
        <ParameterSlider
          label="Pre-delay"
          parameter={EFFECT_PARAMETERS.reverb.preDelaySeconds}
          value={reverb.preDelaySeconds}
          disabled={isReverbNeutral}
          onChange={(preDelaySeconds) => {
            changeReverb({ preDelaySeconds });
          }}
        />
        <ParameterSlider
          label="Brightness"
          parameter={EFFECT_PARAMETERS.reverb.brightnessHz}
          value={reverb.brightnessHz}
          disabled={isReverbNeutral}
          onChange={(brightnessHz) => {
            changeReverb({ brightnessHz });
          }}
        />
      </fieldset>
      <fieldset>
        <legend>Output</legend>
        <ParameterSlider
          label="Treble cutoff"
          parameter={EFFECT_PARAMETERS.treble.cutoffHz}
          value={treble.cutoffHz}
          onChange={(cutoffHz) => {
            onChange({ ...settings, treble: { cutoffHz } });
          }}
        />
        <ParameterSlider
          label="Volume"
          parameter={EFFECT_PARAMETERS.outputGainDb}
          value={settings.outputGainDb}
          onChange={(outputGainDb) => {
            onChange({ ...settings, outputGainDb });
          }}
        />
      </fieldset>
    </>
  );
}
