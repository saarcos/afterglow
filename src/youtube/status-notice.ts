const VISIBLE_MS = 1800;

export class StatusNotice {
  readonly #element = document.createElement("div");
  #hideTimer: number | undefined;

  constructor() {
    this.#element.setAttribute("role", "status");
    Object.assign(this.#element.style, {
      position: "fixed",
      top: "72px",
      right: "24px",
      zIndex: "2147483647",
      padding: "10px 16px",
      borderRadius: "8px",
      background: "rgb(20 20 24 / 92%)",
      color: "white",
      font: "500 14px system-ui, sans-serif",
      pointerEvents: "none",
    });
  }

  show(message: string): void {
    this.#element.textContent = message;
    (document.fullscreenElement ?? document.documentElement).append(this.#element);
    window.clearTimeout(this.#hideTimer);
    this.#hideTimer = window.setTimeout(() => {
      this.#element.remove();
    }, VISIBLE_MS);
  }
}
