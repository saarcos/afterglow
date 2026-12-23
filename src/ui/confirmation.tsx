interface ConfirmationProps {
  readonly question: string;
  readonly confirmLabel: string;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export function Confirmation({
  question,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmationProps) {
  return (
    <div className="confirmation" role="group" aria-label={question}>
      <p>{question}</p>
      <button type="button" className="danger" onClick={onConfirm}>
        {confirmLabel}
      </button>
      <button type="button" autoFocus onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
