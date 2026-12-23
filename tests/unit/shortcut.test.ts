import { describe, expect, it } from "vitest";
import { isShortcut } from "@/youtube/shortcut";

const ALT_A = {
  code: "KeyA",
  altKey: true,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  repeat: false,
};

describe("isShortcut", () => {
  it("accepts Alt+A", () => {
    expect(isShortcut(ALT_A, "KeyA")).toBe(true);
  });

  it.each([
    { altKey: false },
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { repeat: true },
    { code: "KeyB" },
  ])("rejects %o", (change) => {
    expect(isShortcut({ ...ALT_A, ...change }, "KeyA")).toBe(false);
  });
});
