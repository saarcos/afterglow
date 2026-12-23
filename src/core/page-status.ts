import type { EffectSettings } from "@/core/effect-settings";

export const PAGE_STATUSES = ["no-video", "needs-activation", "failed", "off", "on"] as const;

export type PageStatus = (typeof PAGE_STATUSES)[number];

export interface PageState {
  readonly status: PageStatus;
  readonly settings: EffectSettings;
}

export function isPageStatus(value: unknown): value is PageStatus {
  return PAGE_STATUSES.some((status) => status === value);
}
