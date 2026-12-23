# Standards

Each rule prevents a specific problem. If a change needs to break one, the agent stops and asks Sebastián.

## 1. Layers and folders

```
src/
├── core/          data and pure calculation: parameters, ranges, presets, reverb response
├── audio/         effect engine. Uses only the Web Audio API
├── youtube/       what touches the page: the video, the shortcut, the notices
├── platform/      the only place with chrome.* (from phase 3)
├── ui/            React components (from phase 3)
└── entrypoints/   startup: creates the pieces and connects them
tests/
├── unit/          core and pure functions
└── e2e/           engine and extension in real Chromium
```

| Layer | May import |
|---|---|
| `core` | Nothing from other layers |
| `audio` | `core` |
| `youtube` | `core`, `audio` |
| `platform` | `core` |
| `ui` | `core` |
| `entrypoints` | All of them. It only connects pieces |

ESLint checks this table. `core`, `audio` and `ui` are what the web version will reuse, so they know nothing about YouTube or Chrome.

A folder is created when a ticket needs it, not before.

## 2. Architecture rules

| # | Rule | Antipattern it prevents |
|---|---|---|
| A1 | `audio` receives a `BaseAudioContext`. It does not create contexts or look for elements on the page | An engine that cannot export files on the web |
| A2 | Defaults, ranges, units and presets are defined once, in `core` | An engine and a popup with different numbers |
| A3 | A value that can be heard changes with a ramp (`setTargetAtTime` or similar), never by assigning `.value` live | Clicks when moving a control |
| A4 | A `<video>` is connected to the audio in a single place, which remembers the ones already connected | Chrome's error when connecting twice |
| A5 | A `<video>` is not connected until the `AudioContext` is running | A video that goes silent |
| A6 | A connected video is never disconnected. Turning the effect off means switching to the original path | Silence, because Chrome does not return the audio to its normal output |
| A7 | Video changes are detected with events (`playing`, `ratechange`). No `setInterval` or fixed waits | Polling that drains the battery and fails depending on the computer's speed |
| A8 | All processed output goes through the limiter | Distortion when effects add up |
| A9 | Messages between popup and page are a discriminated union in a single file and are validated on arrival | Free-text messages and `any` |
| A10 | What is read from `chrome.storage` is validated and completed with the defaults | An old setting that breaks the extension |
| A11 | Every error is handled with a visible effect or propagated. No empty `catch` | Failures nobody sees |
| A12 | No network and no data collection. Permissions: only those the current ticket uses | A difficult Chrome Web Store review |

Also:

- An abstraction appears with its second real use, not just in case.
- Names include the unit when there is one: `gainDb`, `tailSeconds`, `frequencyHz`.
- Everything in the repository is in English: code, docs, commits, issues and pull requests.

## 3. Comments

Code has no comments. One is allowed only when the reason does not fit in a name, a type or a test:

- The URL of an external document that explains a call.
- The link to a bug in Chrome or a dependency that forces an odd solution.

A comment does not justify leaving something broken. If the code is wrong, it is fixed or reported to Sebastián. ESLint rejects `TODO`, `FIXME`, `HACK`, `@ts-ignore` and `eslint-disable`.

Concepts are explained in `docs/audio.md`, not in the code.

## 4. Tests

- `core` has unit tests written together with the code.
- The engine is tested by measuring the sound it produces with `OfflineAudioContext`: peak volume, bass, reverb tail and absence of jumps. Internal nodes are not tested.
- The extension is tested on our own page that imitates the player. Tests do not depend on YouTube.
- A bug is reproduced with a test before it is fixed.
- A failing test is not deleted or skipped, and its margins are not loosened to make it pass.
- Only Sebastián decides whether something sounds good, by listening to it on YouTube.

## 5. Way of working

### Starting a ticket

Each ticket starts in a new thread. Before writing code, the agent reads the ticket and the code it touches, and explains to Sebastián, in Spanish and without jargon:

1. **What it achieves** and how it shows when using the extension.
2. **How it fits the architecture:** which pieces change, which are new and how information moves between them. With a diagram if there are more than two pieces.
3. **The nuances:** what can go wrong, what limits Chrome or YouTube impose and which alternatives were ruled out.
4. **The decisions it needs from Sebastián**, with alternatives, pros, cons and a recommendation.

If a decision changes the result, the agent waits for the answer before building that part. If there is none, it says so and continues. The agent makes the simple decisions and mentions them.

### During the ticket

1. Work on that ticket only. Do not get ahead on others.
2. If existing code breaks a rule, do not copy it. Fix it if it belongs to your ticket; otherwise, report it.
3. If an API does not behave as the plan says, say so and propose a change. Do not work around it silently.

### Branches

Nobody pushes directly to `main`. Each branch starts from an up-to-date `main` and solves one thing.

| Prefix | Use | Example |
|---|---|---|
| `feature/` | A ticket from the plan | `feature/t-02-settings-and-presets` |
| `fix/` | A bug. Includes the issue number if there is one | `fix/12-silent-after-ad` |
| `docs/` | Documentation only | `docs/audio-guide` |
| `chore/` | Tooling, CI or dependencies | `chore/update-playwright` |

Names are in lowercase and use hyphens.

### Pull requests

1. The title is in the imperative and starts with the ticket if there is one: `T-02: Define settings and presets`.
2. The description uses the repository's template. It never links to a Claude session or thread, not even in the attribution lines.
3. CI is green before asking for review. A failure is fixed in the code, never by skipping the test or the rule.
4. Sebastián reviews and decides the merge. It is a *squash* merge, so each ticket becomes a single commit on `main`.
5. The same pull request updates the ticket's status in `docs/plan.md`.

### Closing a ticket

The agent delivers:

- what changed and how to try it by hand;
- what was not verified;
- the new concept, in a few sentences and without jargon, with the files where it can be seen. If it is about audio, it is added to `docs/audio.md`.
