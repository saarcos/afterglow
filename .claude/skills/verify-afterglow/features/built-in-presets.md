# Built-in presets

Applies one of the seven built-in combinations with one click, or goes through them from the page.

## Sub-features

- `apply`: each preset changes the video, the controls and the saved settings.
- `cycle`: the shortcut goes to the next one and returns to Original at the end.

## How to get to it (user POV)

- The buttons of the **Presets** group in the popup.
- `Alt+S` on the page, outside a text field.

## Driving it with Playwright

Preconditions: the baseline. Run `<verify> built-in-presets`.

- **Apply.** With the effect on, click each button. It becomes pressed, the video takes the preset's speed and pitch, and `chrome.storage` holds its exact settings.
- **Cycle.** From Lo-fi, press `Alt+KeyS` on the page. The notice reads `Afterglow: Original`.
- **Proof.** `evidence/built-in-presets/` has one step per preset, plus `08-shortcut-wraps-to-original`.

## Gotchas

- The journey reads the presets from `src/core/presets.ts`, so it proves they are applied, not that their values are the right ones.
- Original, Bass boosted and Saturated all play at 1x. Only the saved settings and the controls tell them apart here.
- With the effect off, the notice adds `(off)` and the video does not change.
- After the built-in presets, the shortcut continues with the custom ones.
