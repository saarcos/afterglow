# Custom presets

Saves the current settings with a name, applies them later, renames them and deletes them. They survive restarting Chrome.

## Sub-features

- `save`, `apply`, `rename`.
- `restart`: the preset is still there after closing Chrome.
- `delete`: only after confirming.

## How to get to it (user POV)

- Move any control and write a name in **New preset name**.
- The buttons of the **Your presets** group.
- **Rename** and **Delete**, shown when a custom preset is selected.

## Driving it with Playwright

Preconditions: the baseline. Run `<verify> custom-presets`.

- **Save.** Choose Nightcore, press the right arrow on Speed, write `Night drive` and click Save. It is selected and stored with 1.26x.
- **Apply.** Click Original and then Night drive. The video goes to 1x and then to 1.26x.
- **Rename.** Click `button "Rename Night drive"`, write `Sunrise` and click Rename. The stored name changes.
- **Restart.** Close Chromium and open it with the same profile. Sunrise is there and selected.
- **Delete.** Click `button "Delete Sunrise"`, then confirm with Delete. The button disappears and the stored list is empty.
- **Proof.** `evidence/custom-presets/` has six steps, from `01-saved` to `06-deleted`.

## Gotchas

- The name field only appears when the settings match no preset.
- This journey opens its own browsers to be able to restart, so it does not check `pageErrors`.
- `Rename` and `Delete` appear twice, as the action and as the confirmation. Use `exact: true`.
- Not in this journey, but in `tests/e2e`: replacing a repeated name, rejected names, cancelling and damaged data.
