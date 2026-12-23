# Afterglow — Implementation requirements (phase 1 / MVP)

Afterglow is a personal Chrome extension that processes the audio of YouTube videos in real time
to give it slowed, nightcore, reverb and bass boost effects. This document defines what it must do and with which
technologies; the detailed design and the implementation plan are left to whoever implements it.

---

## 1. Goal

Make a song you are tired of sound different again, by applying live effects on YouTube, without paying
for basic features and without downloading anything.

The project has two stages:

1. **Chrome extension** (this document): live effects on YouTube.
2. **Website** (later): processes the user's own audio files and exports the result, reusing the same audio engine.

---

## 2. Functional requirements

### Effects

- **Speed**, adjustable (approx. 0.5x to 1.5x), with the option to keep the pitch or let it change with the speed
  (linked pitch = slowed effect when lowered, nightcore when raised).
- **Reverb**, adjustable: mix amount, tail length, pre-delay and brightness.
- **Bass boost**, adjustable: gain and cutoff frequency.
- **Treble filter** (low-pass), adjustable, for lo-fi effects.
- **Saturation**, adjustable and off by default: breaks up the sound on purpose, as a joke effect.
- **Output volume**, adjustable.
- **Limiter**, always on, to avoid distortion when effects add volume.

### Control

- **Popup** with all the controls, which change the sound live.
- **Turn the effect on/off** to compare with the original, from the popup and with a keyboard shortcut.
- **Built-in presets:** Original, Slowed + reverb, Nightcore, Daycore, Bass boosted, Saturated, Lo-fi.
- **Custom presets:** save the current settings with a name, apply, rename and delete. Built-in ones cannot be modified.
- **Persistence:** the last settings and the presets are kept when closing the popup, reloading the page or restarting Chrome.

---

## 3. Non-functional requirements

- **No dropouts or clicks** when moving controls or turning the effect on/off.
- **No desync** between audio and picture.
- **Robust to YouTube navigation:** it must keep working when going from one video to another without reloading the page.
- **No unexpected silence:** before the processed audio is activated, the video must sound normal.
- **Privacy and minimal permissions:** only access to YouTube and local storage; no network, no data collection.
- **Polished UI:** dark theme, custom-styled sliders, visible values with their unit, consistent spacing.
  It must not look like an improvised extension.
- **Maintainable:** strict TypeScript, pure logic covered by unit tests.

---

## 4. Technologies

| Area | Technology |
| --- | --- |
| Platform | Chrome Extension, Manifest V3 |
| Language | TypeScript (strict) |
| Audio | Web Audio API |
| UI | React + custom CSS (no component libraries) |
| Build | esbuild |
| Storage | `chrome.storage` |
| Unit tests | Vitest |
| E2E tests (optional) | Playwright, loading the extension in Chromium |

---

## 5. Architecture principles

- **Independent audio engine:** audio processing lives in a module that does not depend on Chrome APIs
  or the DOM. It must be usable as is on the website, including rendering without playback for export.
- **Reusable UI components:** the interface controls are built as React components that
  only receive data and callbacks; communication with the extension lives outside them. The website reuses them.
- **A single source of truth** for parameters (defaults, ranges and presets), shared by the engine and the UI.
- **Saved data that tolerates change:** if parameters are added in the future, previously saved settings must not break anything.

---

## 6. Known technical constraints

Points the implementation plan must solve explicitly:

- A video element can only be connected to the Web Audio API once.
- YouTube is a single-page application: the video element may be replaced while navigating.
- Chrome does not allow processed audio to be activated without a prior user interaction.
- YouTube may reset the playback speed when loading a video.
- The keyboard shortcut must not fire while typing in the page's text fields.

---

## 7. Out of scope

- Downloading, recording or exporting audio from YouTube.
- Pitch change independent of speed, looping a section, per-song memory, multi-band equalizer,
  8D effect, vocal filters (later phases).
- Sites other than YouTube.
- Publishing on the Chrome Web Store.

---

## 8. Prior validation

Before building the full project, make a minimal proof of concept with fixed values
(reduced speed with linked pitch, reverb and bass boost) and a shortcut to compare with the original.
Continue only if:

- [ ] The effect sounds better than the original on several familiar songs.
- [ ] There is no desync.
- [ ] It survives changing videos.
- [ ] There are no audible clicks or distortion.

---

## 9. MVP acceptance criteria

- [ ] All the effects in section 2 work live from the popup.
- [ ] The built-in presets sound clearly different from each other.
- [ ] Custom presets and the last settings survive restarting Chrome.
- [ ] Turning the effect on/off is immediate and click-free, from the popup and with the shortcut.
- [ ] It works when navigating between videos from recommendations, playlists and search.
- [ ] The popup clearly shows when it is not on a YouTube page or when the audio needs to be activated.
- [ ] Extreme settings (bass and reverb at maximum) do not distort, unless saturation is on.
- [ ] Typecheck and unit tests are green; no extension errors in the console.
