# Afterglow verification map

The maintained source for verifying what a user can do with Afterglow. Read this index, then the file of the feature you changed.

## Baseline preconditions

- `npm run build` has just run and the doctor passes.
- Each journey starts with an empty profile: the effect off, **Slowed + reverb** selected and no custom presets.
- `<verify>` in these files stands for `npx playwright test -c .claude/skills/verify-afterglow/playwright.config.ts`.

## Proof and skip reporting

- Name the journey, the run folder and the entry points it covered.
- An entry point without a journey is reported as not verified. Another path does not stand in for it.

## Features

| Feature | Journey | Change it when touching |
|---|---|---|
| [Effect switch](effect-switch.md) | `effect-switch` | `src/youtube/player-effect.ts`, `shortcut.ts`, `status-notice.ts`, `src/platform/` |
| [Built-in presets](built-in-presets.md) | `built-in-presets` | `src/core/presets.ts`, `src/ui/preset-*.tsx` |
| [Controls](controls.md) | `controls` | `src/core/effect-settings.ts`, `src/core/parameter-slider.ts`, `src/ui/effect-controls.tsx` |
| [Custom presets](custom-presets.md) | `custom-presets` | `src/core/custom-presets.ts`, `src/ui/save-preset.tsx`, `src/ui/custom-preset-actions.tsx` |
| [Page states](page-states.md) | `page-states` | `src/youtube/player-video.ts`, `src/core/page-status.ts` |

A change in `src/audio/`, `src/entrypoints/` or `public/` can affect all of them. Run them all.
