import { describe, expect, it } from "vitest";
import { NEUTRAL_SETTINGS } from "@/core/effect-settings";
import { PAGE_STATUSES } from "@/core/page-status";
import { parsePageMessage } from "@/platform/page-messages";

describe("parsePageMessage", () => {
  it("accepts a state request", () => {
    expect(parsePageMessage({ type: "state-request" })).toEqual({ type: "state-request" });
  });

  it.each([true, false])("accepts a request to switch the effect to %s", (enabled) => {
    const request = { type: "switch-request", enabled };
    expect(parsePageMessage(request)).toEqual(request);
  });

  it.each(PAGE_STATUSES)("accepts a state with the status %s", (status) => {
    const state = { type: "state", status, settings: NEUTRAL_SETTINGS };
    expect(parsePageMessage(state)).toEqual(state);
  });

  it("completes the settings of a request", () => {
    expect(
      parsePageMessage({ type: "settings-request", settings: { playbackRate: 9 } }),
    ).toEqual({
      type: "settings-request",
      settings: { ...NEUTRAL_SETTINGS, playbackRate: 1.5 },
    });
  });

  it.each([
    undefined,
    null,
    "state-request",
    {},
    { type: "other" },
    { type: "state" },
    { type: "state", status: "on" },
    { type: "state", status: "loud", settings: NEUTRAL_SETTINGS },
    { type: "settings-request" },
    { type: "settings-request", settings: "loud" },
    { type: "switch-request" },
    { type: "switch-request", enabled: "yes" },
  ])("rejects %o", (message) => {
    expect(parsePageMessage(message)).toBeUndefined();
  });
});
