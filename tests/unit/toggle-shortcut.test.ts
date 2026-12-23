import { describe, expect, it } from "vitest";
import { isToggleShortcut } from "@/youtube/toggle-shortcut";

const ALT_A = {
  code: "KeyA",
  altKey: true,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  repeat: false,
};

describe("isToggleShortcut", () => {
  it("accepts Alt+A", () => {
    expect(isToggleShortcut(ALT_A)).toBe(true);
  });

  it.each([
    { altKey: false },
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { repeat: true },
    { code: "KeyB" },
  ])("rejects %o", (change) => {
    expect(isToggleShortcut({ ...ALT_A, ...change })).toBe(false);
  });
});
