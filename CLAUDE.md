# Afterglow

A Chrome extension that applies audio effects to YouTube in real time.

- `IMPLEMENTATION.md`: what the product must do.
- `docs/plan.md`: tickets and current phase.
- `docs/standards.md`: architecture, rules and antipatterns. Mandatory.
- `docs/audio.md`: how the audio works, explained for someone new to it.

## Before writing code

1. Read all of `docs/standards.md` and the current ticket in `docs/plan.md`.
2. Work on that ticket only. Do not start a phase while the decision that opens it is pending.
3. Explain to Sebastián what the ticket achieves, the architecture, the nuances and the decisions you need from them, as section 5 of the standards describes. Talk to them in Spanish.
4. Create a branch from `main`: `feature/`, `fix/`, `docs/` or `chore/`. Never push directly to `main`.

## Commands

| Command | Use |
|---|---|
| `npm install` | Installs dependencies |
| `npm run dev` | Builds into `dist/` and rebuilds on every change |
| `npm run build` | Builds into `dist/` once |
| `npm run check` | Lint, types and unit tests. Must pass before closing a ticket |
| `npm run test:e2e` | Tests the engine and the extension in Chromium. The first time, run `npx playwright install chromium` |

Before closing a ticket, use the `verify-afterglow` skill. It drives the real extension and saves screenshots as proof.

## Most forgotten rules

- Code has no comments, except for the cases in section 3 of the standards.
- A lint error is fixed in the code. The rule is never relaxed or disabled.
- Imports between layers use `@/`, for example `@/core/effect-settings`.
- No dependency or permission is added without asking Sebastián. Approved ones are installed with `npm install --save-exact`.
- Sebastián wants to understand what is being built. Close every ticket with the explanation that section 5 of the standards asks for.
- Everything in the repository is in English: code, docs, commits, issues and pull requests.
- Pull request descriptions never link to a Claude session or thread.
