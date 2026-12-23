import type { PageStatus } from "@/core/page-status";
import { sendToActivePage } from "@/platform/page-messages";

const STATUS_TEXT: Record<PageStatus, string> = {
  "no-video": "Open a video to use Afterglow.",
  "needs-activation": "Click anywhere on the page to start the effect.",
  failed: "Afterglow could not process this video.",
  off: "The effect is off. Press Alt+A on the page to turn it on.",
  on: "The effect is on. Press Alt+A on the page to turn it off.",
};
const UNREACHABLE_TEXT = "Open a YouTube video. If it is already open, reload the page.";

function show(text: string): void {
  const element = document.querySelector("[role=status]");
  if (element) element.textContent = text;
}

sendToActivePage({ type: "status-request" })
  .then((status) => {
    show(status ? STATUS_TEXT[status] : UNREACHABLE_TEXT);
  })
  .catch((error: unknown) => {
    console.error("Afterglow could not read the page status", error);
    show("Afterglow could not read the page status.");
  });
