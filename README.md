<div align="center">

<img src="public/icons/icon-128.png" width="96" alt="">

# Afterglow

**Slowed, nightcore, reverb and bass boost for YouTube, live in your browser.**

<img src="docs/images/demo.gif" width="360" alt="The Afterglow popup. The landscape at the top changes as the presets and sliders move.">

</div>

Afterglow is a Chrome extension that changes how a YouTube video sounds while it plays. Pick a preset or move the controls, and you hear the change right away. Nothing is downloaded or uploaded.

It is an early version and is not in the Chrome Web Store yet. You can [install it from the source](#install).

## Presets

| | | |
|:---:|:---:|:---:|
| <img src="docs/images/landscape-slowed-reverb.png" alt="Landscape of Slowed + reverb"> | <img src="docs/images/landscape-nightcore.png" alt="Landscape of Nightcore"> | <img src="docs/images/landscape-daycore.png" alt="Landscape of Daycore"> |
| **Slowed + reverb**<br>Slower and deeper, with a long echo | **Nightcore**<br>Faster and higher | **Daycore**<br>Slower and deeper, with no echo |
| <img src="docs/images/landscape-bass-boosted.png" alt="Landscape of Bass boosted"> | <img src="docs/images/landscape-saturated.png" alt="Landscape of Saturated"> | <img src="docs/images/landscape-lo-fi.png" alt="Landscape of Lo-fi"> |
| **Bass boosted**<br>Much stronger bass | **Saturated**<br>Broken, distorted bass, as a joke | **Lo-fi**<br>Soft treble, like an old tape |

There is also **Original**, which leaves the song as it is. Move any control and you can save the result as your own preset.

## Using it

| Effect on | Effect off |
|:---:|:---:|
| <img src="docs/images/popup-on.png" width="320" alt="Popup with the effect on: a sunset over hills, the presets and ten sliders"> | <img src="docs/images/popup-off.png" width="320" alt="Popup with the effect off: the same controls under a night sky with a moon"> |

1. Play a YouTube video and click the Afterglow icon in the toolbar.
2. Turn the switch on. The moon becomes a sun.
3. Choose a preset, then adjust it with the sliders. A double click on a slider returns it to its neutral value.

Two shortcuts work on the YouTube page:

| Shortcut | What it does |
|---|---|
| <kbd>Alt</kbd> + <kbd>A</kbd> | Turns the effect on and off, to compare with the original |
| <kbd>Alt</kbd> + <kbd>S</kbd> | Goes to the next preset, including yours |

Good to know:

- **Each tab is independent.** The effect plays only in the tabs where you turn it on.
- **Pages load with the effect off.** Your last settings are remembered as the starting point.
- **Ads play without the effect**, and live streams keep their normal speed.

### The controls

The landscape is a picture of your settings, so you can see what each control does:

| Control | What you hear | What you see |
|---|---|---|
| **Speed** | Slower and deeper, or faster and higher | The sun goes down or up |
| **Keep pitch** | The speed changes, but the pitch does not | |
| **Bass** | Stronger low sounds | The hills on the left rise |
| **Below** | How far up the bass boost reaches | Those hills get wider |
| **Saturation** | The sound breaks up | The hills turn jagged |
| **Treble** | Lower it for a softer, muffled sound | The land on the right sinks |
| **Volume** | How loud everything comes out | |
| **Reverb** | How much echo there is | The sun leaves echoes behind |
| **Tail** | How long the echo lasts | The echoes spread out |
| **Pre-delay** | The pause before the echo | The first echo moves away from the sun |
| **Brightness** | How clear the echo sounds | The echoes keep their size |

## How it works

Afterglow takes the sound of the video and passes it through a chain of effects before it reaches your speakers, like a guitar through its pedals. It uses the Web Audio API, which is built into the browser.

```mermaid
flowchart TB
    video([YouTube video]) -->|effect off| speakers([Speakers])
    video -->|effect on| bass[Bass boost]
    bass --> saturation[Saturation]
    saturation --> treble[Treble filter]
    treble -->|direct sound| volume[Volume]
    treble --> reverb[Reverb]
    reverb -->|echo| volume
    volume --> limiter[Limiter]
    limiter --> speakers
```

- **Speed** is not in the chain. The video itself plays slower or faster, so picture and sound stay together. The pitch follows the speed, as on a record, unless **Keep pitch** is on.
- **Reverb** imitates a room. The extension builds the echo of that room and applies it to the song.
- **The limiter** lowers the loudest peaks, so adding effects does not distort the sound. Only **Saturation** breaks it on purpose.
- **Turning the effect off** switches back to the untouched sound of the video.

[How the audio works](docs/audio.md) explains each effect from zero, with no audio knowledge needed.

## Install

You need Chrome 120 or later, [Node.js](https://nodejs.org) 22.18 or later, and Git.

1. Download and build the extension:

   ```sh
   git clone https://github.com/saarcos/afterglow.git
   cd afterglow
   npm install
   npm run build
   ```

2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.
4. Reload any YouTube tab that was already open.

To update, run `git pull`, `npm install` and `npm run build`. Then reload the extension in `chrome://extensions`, and the YouTube tabs too.

## Privacy

Afterglow collects no data and makes no network requests. It runs only on YouTube, and its only extra permission is `storage`, which keeps your settings and presets in your browser.

## Development

It is written in TypeScript, with React for the popup and esbuild for the build.

| Command | Use |
|---|---|
| `npm run dev` | Builds into `dist/` and rebuilds on every change |
| `npm run check` | Lint, types and unit tests |
| `npm run test:e2e` | Tests the engine and the extension in Chromium. The first time, run `npx playwright install chromium` |

- [Requirements](IMPLEMENTATION.md): what the product must do
- [Plan](docs/plan.md): tickets and current phase
- [Standards](docs/standards.md): architecture and rules
- [How the audio works](docs/audio.md)
