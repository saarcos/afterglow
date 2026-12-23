import { describe, expect, it } from "vitest";
import { PAGE_STATUSES } from "@/core/page-status";
import { parsePageMessage } from "@/platform/page-messages";

describe("parsePageMessage", () => {
  it("accepts a status request", () => {
    expect(parsePageMessage({ type: "status-request" })).toEqual({ type: "status-request" });
  });

  it.each([true, false])("accepts a request to switch the effect to %s", (enabled) => {
    const request = { type: "switch-request", enabled };
    expect(parsePageMessage(request)).toEqual(request);
  });

  it.each(PAGE_STATUSES)("accepts the status %s", (status) => {
    expect(parsePageMessage({ type: "status", status })).toEqual({ type: "status", status });
  });

  it.each([
    undefined,
    null,
    "status-request",
    {},
    { type: "other" },
    { type: "status" },
    { type: "status", status: "loud" },
    { type: "switch-request" },
    { type: "switch-request", enabled: "yes" },
  ])("rejects %o", (message) => {
    expect(parsePageMessage(message)).toBeUndefined();
  });
});
