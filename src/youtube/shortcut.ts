export interface KeyPress {
  code: string;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  repeat: boolean;
}

export function isShortcut(key: KeyPress, code: string): boolean {
  return (
    key.code === code &&
    key.altKey &&
    !key.ctrlKey &&
    !key.metaKey &&
    !key.shiftKey &&
    !key.repeat
  );
}

export function onShortcut(code: string, listener: () => void): void {
  document.addEventListener(
    "keydown",
    (event) => {
      if (!isShortcut(event, code) || isTyping(event)) return;
      event.preventDefault();
      event.stopPropagation();
      listener();
    },
    { capture: true },
  );
}

function isTyping(event: KeyboardEvent): boolean {
  const target = event.composedPath()[0];
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.matches("input, textarea, select"))
  );
}
