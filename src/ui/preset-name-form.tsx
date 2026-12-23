import { useState, type ReactNode } from "react";
import { MAX_PRESET_NAME_LENGTH } from "@/core/custom-presets";

interface PresetNameFormProps {
  readonly label: string;
  readonly submitLabel: string;
  readonly initialName: string;
  readonly autoFocus: boolean;
  readonly findProblem: (name: string) => string | undefined;
  readonly onSubmit: (name: string) => void;
  readonly children?: ReactNode;
}

export function PresetNameForm({
  label,
  submitLabel,
  initialName,
  autoFocus,
  findProblem,
  onSubmit,
  children,
}: PresetNameFormProps) {
  const [name, setName] = useState(initialName);
  const [problem, setProblem] = useState<string>();

  return (
    <form
      className="preset-name"
      onSubmit={(event) => {
        event.preventDefault();
        const found = findProblem(name);
        setProblem(found);
        if (found !== undefined) return;
        setName("");
        onSubmit(name.trim());
      }}
    >
      <input
        type="text"
        aria-label={label}
        placeholder={label}
        maxLength={MAX_PRESET_NAME_LENGTH}
        autoFocus={autoFocus}
        value={name}
        onChange={({ target }) => {
          setName(target.value);
          setProblem(undefined);
        }}
      />
      <button type="submit" className="primary">{submitLabel}</button>
      {children}
      {problem !== undefined && <p role="alert">{problem}</p>}
    </form>
  );
}
