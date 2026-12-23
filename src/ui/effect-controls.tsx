import { EFFECT_PARAMETERS, type EffectSettings } from "@/core/effect-settings";
import type { ControlName } from "@/ui/control-hints";
import { ParameterSlider } from "@/ui/parameter-slider";

interface EffectControlsProps {
  readonly settings: EffectSettings;
  readonly onChange: (settings: EffectSettings) => void;
  readonly onPoint: (control: ControlName) => void;
}

export function EffectControls({ settings, onChange, onPoint }: EffectControlsProps) {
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
    <div className="controls">
      <ParameterSlider
        label="Speed"
        parameter={EFFECT_PARAMETERS.playbackRate}
        value={settings.playbackRate}
        onChange={(playbackRate) => {
          onChange({ ...settings, playbackRate });
        }}
        onPoint={() => {
          onPoint("speed");
        }}
      >
        <label className="keep-pitch">
          <input
            type="checkbox"
            checked={settings.keepPitch}
            onChange={({ target }) => {
              onChange({ ...settings, keepPitch: target.checked });
            }}
          />
          Keep pitch
        </label>
      </ParameterSlider>
      <ParameterSlider
        label="Volume"
        parameter={EFFECT_PARAMETERS.outputGainDb}
        value={settings.outputGainDb}
        onChange={(outputGainDb) => {
          onChange({ ...settings, outputGainDb });
        }}
        onPoint={() => {
          onPoint("volume");
        }}
      />
      <div role="group" aria-label="Tone">
        <ParameterSlider
          label="Bass"
          parameter={EFFECT_PARAMETERS.bass.gainDb}
          value={bass.gainDb}
          onChange={(gainDb) => {
            changeBass({ gainDb });
          }}
          onPoint={() => {
            onPoint("bass");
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
          onPoint={() => {
            onPoint("below");
          }}
        />
        <ParameterSlider
          label="Saturation"
          parameter={EFFECT_PARAMETERS.saturation}
          value={settings.saturation}
          onChange={(saturation) => {
            onChange({ ...settings, saturation });
          }}
          onPoint={() => {
            onPoint("saturation");
          }}
        />
        <ParameterSlider
          label="Treble"
          parameter={EFFECT_PARAMETERS.treble.cutoffHz}
          value={treble.cutoffHz}
          onChange={(cutoffHz) => {
            onChange({ ...settings, treble: { cutoffHz } });
          }}
          onPoint={() => {
            onPoint("treble");
          }}
        />
      </div>
      <div role="group" aria-label="Reverb">
        <ParameterSlider
          label="Reverb"
          parameter={EFFECT_PARAMETERS.reverb.mix}
          value={reverb.mix}
          onChange={(mix) => {
            changeReverb({ mix });
          }}
          onPoint={() => {
            onPoint("reverb");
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
          onPoint={() => {
            onPoint("tail");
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
          onPoint={() => {
            onPoint("preDelay");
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
          onPoint={() => {
            onPoint("brightness");
          }}
        />
      </div>
    </div>
  );
}
