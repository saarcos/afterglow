import { normalizeSettings, type EffectSettings } from "@/core/effect-settings";
import { isPageStatus, type PageState } from "@/core/page-status";

export type PageRequest =
  | { readonly type: "state-request" }
  | { readonly type: "switch-request"; readonly enabled: boolean }
  | { readonly type: "settings-request"; readonly settings: EffectSettings };

export type PageMessage = PageRequest | ({ readonly type: "state" } & PageState);

const NO_RECEIVER = "Receiving end does not exist";

export function parsePageMessage(value: unknown): PageMessage | undefined {
  if (typeof value !== "object" || value === null || !("type" in value)) return undefined;
  if (value.type === "state-request") return { type: "state-request" };
  if (
    value.type === "switch-request" &&
    "enabled" in value &&
    typeof value.enabled === "boolean"
  ) {
    return { type: "switch-request", enabled: value.enabled };
  }
  if (!("settings" in value) || typeof value.settings !== "object" || value.settings === null) {
    return undefined;
  }
  const settings = normalizeSettings(value.settings);
  if (value.type === "settings-request") return { type: "settings-request", settings };
  if (value.type === "state" && "status" in value && isPageStatus(value.status)) {
    return { type: "state", status: value.status, settings };
  }
  return undefined;
}

export function answerPageRequests(answer: (request: PageRequest) => Promise<PageState>): void {
  chrome.runtime.onMessage.addListener((message: unknown, _sender, respond) => {
    const request = parsePageMessage(message);
    if (!request || request.type === "state") return false;
    answer(request)
      .then((state) => {
        respond({ type: "state", ...state } satisfies PageMessage);
      })
      .catch((error: unknown) => {
        console.error("Afterglow could not answer the popup", error);
        respond(undefined);
      });
    return true;
  });
}

export async function sendToActivePage(
  request: PageRequest,
): Promise<PageState | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return undefined;
  const answer = parsePageMessage(await sendToPage(tab.id, request));
  return answer?.type === "state" ? answer : undefined;
}

async function sendToPage(tabId: number, message: PageRequest): Promise<unknown> {
  try {
    return await chrome.tabs.sendMessage<PageRequest, unknown>(tabId, message);
  } catch (error) {
    if (error instanceof Error && error.message.includes(NO_RECEIVER)) return undefined;
    throw error;
  }
}
