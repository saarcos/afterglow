interface EffectSwitchProps {
  readonly enabled: boolean;
  readonly disabled: boolean;
  readonly onChange: (enabled: boolean) => void;
}

export function EffectSwitch({ enabled, disabled, onChange }: EffectSwitchProps) {
  return (
    <label>
      <input
        type="checkbox"
        role="switch"
        checked={enabled}
        disabled={disabled}
        onChange={({ target }) => {
          onChange(target.checked);
        }}
      />
      Effect
    </label>
  );
}
