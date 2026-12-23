# Plan

Each ticket has its own thread, branch and pull request, as section 5 of `standards.md` describes.

| Ticket | Result | Depends on | Status |
|---|---|---|---|
| **Phase 1: preliminary version** | | | **Approved on 2026-12-23** |
| T-01 | One fixed effect toggled with `Alt+A` | | Done |
| **Phase 2: full engine** | | | |
| T-02 | Parameters, ranges and the six presets | T-01 | Done |
| T-03 | All effects, adjustable live | T-02 | Done |
| T-04 | Correct behavior with ads, miniplayer and live streams | T-03 | Done |
| **Phase 3: working popup** | | | |
| T-05 | Saved settings and communication with the page | T-03 | Done |
| T-06 | Popup with all the controls | T-05 | Done |
| T-07 | Custom presets | T-06 | Done |
| **Phase 4: design and publishing** | | | |
| T-08 | Polished popup design | Phase 3 decision | Done |
| T-10 | Saturated bass, as a joke effect | T-08 | Done |
| T-09 | Chrome Web Store release | T-08 and the decision to publish | Pending |

```
T-01 ─► T-02 ─► T-03 ─┬─► T-04 ──────────────────┐
                      └─► T-05 ─► T-06 ─► T-07 ──┴─► decision ─► T-08 ─► T-09
```

T-04 and T-05 can run in parallel. The rest go in order.

## Phase 1: preliminary version

**T-01. Foundation and proof of concept.** A single effect with fixed values.

### Listening test

Repeated after every ticket that changes the sound, with familiar songs and headphones:

- [ ] The effect sounds better than the original on several of them.
- [ ] Picture and sound stay together. It is easiest to notice when someone sings to the camera.
- [ ] It keeps working when moving to another video from recommendations, a playlist and search.
- [ ] There are no clicks when toggling, and no distortion in the loud parts.
- [ ] An ad in the middle does not leave the effect broken.

**Decision (2026-12-23):** continue. Sebastián tried it on YouTube and it sounds as good as the extension already in use.

## Phase 2: full engine

### T-02. Parameters and presets

- **Achieves:** a single definition of what can be adjusted, within which limits and with which values.
- **Includes:** every parameter in section 2 of `IMPLEMENTATION.md`, with unit, range and default; the six built-in presets; a function that validates and completes an incomplete or old setting.
- **Does not include:** changes to the sound or the interface.
- **Keep in mind:** the engine, the popup and the saved data depend on this shape. Changing it later costs more.
- **Possible decision:** the character of each preset. The values are tuned by ear in T-06.
- **Done when:** every preset is within range, and a saved setting with missing, extra or invalid fields becomes a usable one.

### T-03. Effects adjustable live

- **Achieves:** an engine that accepts new settings while the music plays.
- **Includes:** treble filter, output volume and updates to every parameter.
- **Keep in mind:** the reverb's length and brightness cannot be moved like a volume. Another tail has to be built and crossfaded with the previous one, without doing it on every step of the slider.
- **Also:** with every parameter neutral, the limiter used to change the volume: +3.4 dB at normal levels and -1.3 dB on a 0.9 peak tone. The Original preset must sound like the untouched video.
- **Done when:** tests measure that no parameter clicks when it changes, and that combined extremes do not distort.

### T-04. YouTube cases

- **Achieves:** an effect that behaves well beyond the simple case.
- **Includes:** ads, miniplayer, playlists, live streams and speed changes made from YouTube's menu.
- **Decisions (2026-12-23):** ads play without the effect. A speed chosen in YouTube's menu wins for that video, and the next one returns to the preset's. Turning the effect off and on, or changing to a preset with another speed, also returns to it.
- **Live streams:** they keep every effect except the speed, which stays at 1x. Faster would run out of video, and slower would fall further and further behind.
- **Keep in mind:** YouTube marks an ad with the class `ad-showing` on the player and a live stream with `ytp-live` on the time display. If either changes, `src/youtube/player-video.ts` is the only file to update.
- **Done when:** each case has a defined behavior, a test on the test page and a manual check on YouTube.

Phase 3 does not wait for a decision: presets are easier to judge with the popup at hand.

## Phase 3: working popup

### T-05. Saving and communication

- **Achieves:** settings that survive closing Chrome, and a popup that can talk to the page.
- **Includes:** the `platform` layer, the last setting in `chrome.storage` and the page's status: no video, audio not activated yet, on or off.
- **New permission:** `storage`.
- **Keep in mind:** there may be several YouTube tabs open, and each one controls its own effect. T-06 measured that a click in the popup does activate the active tab, because Chrome passes it along with the message.
- **Decisions (2026-12-23):**
  - Changed after using it: each tab is independent. Turning the effect on or changing a setting never reaches another tab. At first, all tabs shared both.
  - The last settings are the starting point of every tab, until the effect is turned on or changed in it. From then on, the tab keeps its own until it reloads.
  - A page always starts with the effect off when it loads. Moving to another video without reloading keeps it on.
- **New dependency:** `@types/chrome`, for development only.
- **Done when:** the setting is restored after reloading and after restarting Chrome, and damaged data breaks nothing.

### T-06. Popup with controls

- **Achieves:** using everything without touching code.
- **Includes:** on/off, the six presets, one control per parameter with its unit, and status notices. Minimal styling, no final design.
- **New dependencies:** `react`, `react-dom`, their types and `eslint-plugin-react-hooks`.
- **Keep in mind:** components only receive data and callbacks, so the web version can reuse them.
- **Decisions (2026-12-23):** React and its supporting packages are approved, and `Alt+S` stays.
- **Adjusted by ear:** Bass boosted sounded almost like the original, so its boost now reaches 180 Hz instead of 100.
- **Postponed:** the rest of the final preset values. Sebastián tunes them by ear with the popup, and they go in a later pull request.
- **Done when:** every control is heard as it moves, and the six presets sound clearly different.

### T-07. Custom presets

- **Achieves:** saving your own combinations.
- **Includes:** saving with a name, applying, renaming and deleting. Built-in presets cannot be changed.
- **Decisions (2026-12-23):**
  - Saving with the name of another custom preset asks whether to replace it. That is also how a preset is updated.
  - Deleting asks for confirmation inside the popup.
- **Also:**
  - Names ignore case and surrounding spaces when compared. Built-in names cannot be used, and renaming never replaces another preset.
  - Settings identical to an existing preset cannot be saved again, because the popup could not tell which one is selected.
  - `Alt+S` goes through the custom presets after the built-in ones.
- **Keep in mind:** Chrome ties saved data to the extension's identity. Uninstalling it deletes the presets, and the Chrome Web Store version will start without the ones saved in the development version.
- **Done when:** presets survive restarting Chrome.

**Phase decision:** go through section 9 of `IMPLEMENTATION.md` and use it for a few days. Then: refine, move on to design or stop.

## Phase 4: design and publishing

### T-08. Popup design

- **Achieves:** an extension that does not look improvised.
- **Decision first:** Sebastián picks a visual direction from proposals before any code is written.
- **Decisions (2026-12-23):**
  - Matte graphite with a landscape across the top. The landscape is drawn from the settings, so it shows what each control does to someone who knows no audio.
  - Horizontal sliders. Knobs were discarded because some were awkward to move.
  - At night, with a moon, when the effect is off.
  - The icon is a sun crossed by waves. Its sources are in `assets/`. The 16 px version has two waves instead of three, so they stay apart.
- **Also:**
  - The landscape shows the settings, not the song. It does not listen to the audio.
  - Frequencies from 1,000 Hz up are written in kHz.
  - Rename and Delete appear once, for the selected custom preset.
  - A double click on a slider returns it to its neutral value.
  - The popup is at most 600 px tall, the limit in Chrome. Custom presets scroll sideways.
  - The font, Barlow Semi Condensed, is bundled in `public/fonts` with its license, because the extension does not use the network.

### T-10. Saturation

- **Achieves:** the broken sound of bass boosted memes, which the limiter prevents with the other controls.
- **Includes:** a **Saturation** control, off by default, and the **Saturated** preset.
- **Decision (2026-12-23):** it is separate from the bass boost, so the Bass control and the Bass boosted preset stay as they were.
- **Also:**
  - The popup had no room for another row, so **Volume** moved next to **Speed**, and **Keep original pitch** became **Keep pitch**.
  - Seven built-in presets fill two rows, each button as wide as its name needs.
- **Keep in mind:** the volume chosen on YouTube is applied before the effects. The engine receives it so that turning YouTube down also turns the saturated sound down.

### T-09. Publishing

- **Only if the decision is to publish.**
- **Includes:** texts, screenshots, privacy policy and store listing. Sebastián approves sending it for review.

## Later: web version

It processes the user's own files and lets them download the result. It reuses `core`, `audio` and `ui`: the same engine that plays live today runs on an `OfflineAudioContext`, which calculates the audio without playing it. The engine tests already use it this way. Speed is the exception: on YouTube the `<video>` changes it, and the web version will have to solve it separately.

It is split into tickets when phase 4 ends. It does not include downloading audio from YouTube, which stays out of scope.
