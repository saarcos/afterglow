# Controls

Ten sliders and one checkbox adjust the sound while it plays. Each one shows its value with its unit.

## Sub-features

- `move`: every slider changes its text and the saved settings.
- `keep-pitch`: the speed changes without changing the pitch.
- `reset`: a double click returns a slider to its neutral value.
- `disabled`: controls that cannot be heard are disabled.

## How to get to it (user POV)

- Drag a slider in the popup, or focus it and use the arrow keys.
- The **Keep pitch** checkbox next to **Speed**.
- Double click on a slider.

## Driving it with Playwright

Preconditions: the baseline. Run `<verify> controls`.

- **Move.** With Slowed + reverb on, press an arrow key on each slider. Its `aria-valuetext` and the saved settings change. The video goes to 0.84x.
- **Keep pitch.** Check `checkbox "Keep pitch"`. The video keeps 0.84x and preserves the pitch.
- **Reset.** Double click `slider "Bass"`. It reads `0 dB` and `Below` becomes disabled.
- **Proof.** `evidence/controls/` has `01-before`, `02-every-slider-moved`, `03-keep-pitch` and `04-bass-reset`.

## Gotchas

- `Below` needs Bass above 0. `Tail`, `Pre-delay` and `Brightness` need Reverb above 0. Start from Slowed + reverb.
- Names need `exact: true`: "Reverb" also matches the "Slowed + reverb" button by text.
- Saturation starts at its minimum, so it has to move right.
- A new slider makes the count in the journey fail. Add it to the list.
- Dragging with the mouse is not verified, only the keyboard and the double click.
- The popup cannot be taller than 600 px. `tests/e2e/popup.spec.ts` checks it.
