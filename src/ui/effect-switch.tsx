interface EffectSwitchProps {
  readonly enabled: boolean;
  readonly disabled: boolean;
  readonly onChange: (enabled: boolean) => void;
}

export function EffectSwitch({ enabled, disabled, onChange }: EffectSwitchProps) {
  return (
    <input
      type="checkbox"
      role="switch"
      className="effect-switch"
      aria-label="Effect"
      checked={enabled}
      disabled={disabled}
      onChange={({ target }) => {
        onChange(target.checked);
      }}
    />
  );
}
