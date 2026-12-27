# Effect switch

Turns the effect on and off to compare with the original song. A page always loads with the effect off and remembers the last settings.

## Sub-features

- `switch-on`, `switch-off`: from the popup.
- `shortcut-on`: from the page, with a notice.
- `reload`: the effect is off again and the last settings stay selected.

## How to get to it (user POV)

- The **Effect** switch at the top of the popup.
- `Alt+A` on the page, outside a text field.

## Driving it with Playwright

Preconditions: the baseline. Run `<verify> effect-switch`.

- **Popup.** Click `switch "Effect"`. The status reads `The effect is on.` and the video goes to 0.85x without keeping the pitch. Click again: `The effect is off.` and 1x.
- **Shortcut.** Press `Alt+KeyA` on the page. The notice reads `Afterglow: on`.
- **Reload.** Choose Nightcore with `Alt+KeyS`, reload and play. The status is `The effect is off.`, the video is at 1x and Nightcore is still selected.
- **Proof.** `evidence/effect-switch/` has five steps, from `01-before` to `05-reload-off-with-last-settings`.

## Gotchas

- The notice disappears after 1.8 seconds. Check it right after the key press.
- Shortcuts go to the page in front. Call `player.bringToFront()` after using the popup.
- Not in this journey, but in `tests/e2e`: independent tabs, shortcuts ignored while typing, a page without a previous click and an extension reloaded with the page open.
