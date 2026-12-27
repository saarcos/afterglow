---
name: verify-afterglow
description: Drives the real Afterglow Chrome extension (popup, page shortcuts and video) in an isolated Chromium and captures screenshots, accessibility snapshots and saved data as proof. Use before closing a ticket or opening a pull request, after changing anything in src/, public/ or scripts/, or when asked whether something broke.
---

# Verify Afterglow

The surface is a Chrome extension: a popup, two page shortcuts (`Alt+A`, `Alt+S`) and the `<video>` they change. Journeys are Playwright specs that reuse the fixture in `tests/e2e/extension-fixture.ts`. They open a local page that imitates the YouTube player, so no request reaches YouTube.

Run every command from the repository root. They work in PowerShell and Bash.

## Launch

```
npm run build
```

It is ready when the command exits with 0 and `dist/content.js` exists. The first time on a machine, run `npm install` and `npx playwright install chromium`.

There is no server to keep alive. Each journey starts its own headless Chromium with an empty temporary profile and closes it at the end. The user's Chrome and its presets are never touched.

`npm run build` deletes and recreates `dist/`. Never build, or run `npm run dev` or `npm run test:e2e`, while journeys are running. Journeys can run side by side with each other.

## Doctor

```
npx playwright test -c .claude/skills/verify-afterglow/playwright.config.ts --project=doctor
```

It checks that `dist/` is newer than `src/` and `public/`, that Chromium loads the extension and that the page answers the popup. Every journey runs it first and does not start if it fails.

| Failure | Meaning |
|---|---|
| `dist is stale` | Run `npm run build` |
| `ERR_BLOCKED_BY_CLIENT` on `popup.html` | Chromium did not load the extension, or `EXTENSION_ID` in the fixture does not match |
| `Executable doesn't exist` | Run `npx playwright install chromium` |

## Drive

All the journeys, about 20 seconds:

```
npx playwright test -c .claude/skills/verify-afterglow/playwright.config.ts
```

One journey, by its file name:

```
npx playwright test -c .claude/skills/verify-afterglow/playwright.config.ts built-in-presets
```

Choose the journey from the [feature map](features/README.md). If the change adds or alters behavior that no journey covers, extend the journey and its feature file in the same change.

Helpers for a journey, imported from `./evidence` and `./harness`:

| Helper | Use |
|---|---|
| `player` fixture | A page with the video already playing |
| `openPopupOver(player, status)` | Opens the popup at its real width, over that page, and waits for the status |
| `speed(player)` | The rate and pitch that the video really has |
| `readStorage(popup)` | What was written to `chrome.storage.local` |
| `prove(step, { player, popup })` | Captures the evidence of a step |
| `pageErrors` fixture | Console errors and warnings. End every journey expecting `[]` |

Find elements by role and accessible name: `getByRole("switch", { name: "Effect" })`, `getByRole("slider", { name: "Bass", exact: true })`, `getByRole("button", { name: "Nightcore", exact: true })`.

## Before closing a ticket

The journeys are the proof. The full gate also needs the existing tests. Run these three at the same time, in one tool call:

```
npm run lint
```

```
npm run typecheck
```

```
npm test
```

Then, once they finish, build and run the browser tests:

```
npm run build
```

```
npx playwright test --fully-parallel --workers=4
```

Then the journeys. Do not run the browser tests and the journeys at the same time: too many browsers cause timeouts that are not real failures.

## Evidence

Each run writes to `.verify/<date>/`, which Git ignores:

- `evidence/<journey>/NN-<step>.player.png`, `.popup.png`, `.popup.aria.txt` and `.state.json` (video rate, pitch and saved data).
- `report.json`: the result of every journey.
- `failures/`: the trace of each failed journey. Nothing is kept there for the ones that pass.

Proof standards:

- Use the path a user has: click, type or press a key. Do not write to `chrome.storage` or call the engine to reach a state.
- Capture before and after the action, not only the final screen.
- Check the side effect too: the rate of the video and the saved data, not only what the popup says.
- The imitation of the player is the only mock.
- Open the images. A journey can pass while the popup looks wrong.
- Never loosen, skip or delete a check to make a journey pass. Report the failure.

What a green run does not prove, and must be reported as not verified:

- **How it sounds.** `tests/e2e/effect-engine.spec.ts` measures the sound; only Sebastián judges it.
- **The real YouTube.** Its page can change. The manual listening test is in `docs/plan.md`.
- **The popup as Chrome's own bubble.** Journeys open the same page in a tab.

## Cleanup

There is nothing to stop: Playwright closes the browsers it opened and deletes their profiles, also when a journey fails. If a run is interrupted, stop only the process you started, never by name, because that would close the user's Chrome.

Evidence stays in `.verify/` until someone deletes it. Do not delete it as part of a run.
