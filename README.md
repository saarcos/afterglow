# Afterglow

A Chrome extension that applies audio effects to YouTube in real time. It is an early version: for now it has a single effect, slowed + reverb with a bass boost.

## Try it

1. Run `npm install` and `npm run build`, which creates the `dist` folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.
4. Open or reload a YouTube video and press `Alt+A` to turn the effect on and off. Press `Alt+S` to go through the presets.

After rebuilding, reload the extension in `chrome://extensions` and the YouTube page too.

## More

- [Plan](docs/plan.md)
- [How the audio works](docs/audio.md)
- [Standards](docs/standards.md)
- [Requirements](IMPLEMENTATION.md)
