import type { PresetNameStatus } from "@/core/custom-presets";

export const NAME_PROBLEMS: Record<PresetNameStatus, string | undefined> = {
  available: undefined,
  empty: "Write a name.",
  "built-in": "Built-in presets cannot be changed. Choose another name.",
  taken: "Another preset has that name. Choose another one.",
};
