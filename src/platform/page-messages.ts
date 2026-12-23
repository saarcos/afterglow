import { isPageStatus, type PageStatus } from "@/core/page-status";

export type PageRequest =
  | { readonly type: "status-request" }
  | { readonly type: "switch-request"; readonly enabled: boolean };

export type PageMessage =
  | PageRequest
  | { readonly type: "status"; readonly status: PageStatus };

const NO_RECEIVER = "Receiving end does not exist";

export function parsePageMessage(value: unknown): PageMessage | undefined {
  if (typeof value !== "object" || value === null || !("type" in value)) return undefined;
  if (value.type === "status-request") return { type: "status-request" };
  if (
    value.type === "switch-request" &&
    "enabled" in value &&
    typeof value.enabled === "boolean"
  ) {
    return { type: "switch-request", enabled: value.enabled };
  }
  if (value.type === "status" && "status" in value && isPageStatus(value.status)) {
    return { type: "status", status: value.status };
  }
  return undefined;
}

export function answerPageRequests(answer: (request: PageRequest) => Promise<PageStatus>): void {
  chrome.runtime.onMessage.addListener((message: unknown, _sender, respond) => {
    const request = parsePageMessage(message);
    if (!request || request.type === "status") return false;
    answer(request)
      .then((status) => {
        respond({ type: "status", status } satisfies PageMessage);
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
): Promise<PageStatus | undefined> {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab?.id === undefined) return undefined;
  const answer = parsePageMessage(await sendToPage(tab.id, request));
  return answer?.type === "status" ? answer.status : undefined;
}

async function sendToPage(tabId: number, message: PageRequest): Promise<unknown> {
  try {
    return await chrome.tabs.sendMessage<PageRequest, unknown>(tabId, message);
  } catch (error) {
    if (error instanceof Error && error.message.includes(NO_RECEIVER)) return undefined;
    throw error;
  }
}
