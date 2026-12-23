# Afterglow

A Chrome extension that applies audio effects to YouTube in real time. It is an early version: the presets are chosen with the keyboard, and the popup only shows the status.

## Try it

1. Run `npm install` and `npm run build`, which creates the `dist` folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.
4. Open or reload a YouTube video and press `Alt+A` to turn the effect on and off. Press `Alt+S` to go through the presets.
5. Click the Afterglow icon in the toolbar to see the status of the page.

The last settings are remembered and shared by all YouTube tabs. A page always loads with the effect off.

After rebuilding, reload the extension in `chrome://extensions` and the YouTube page too.

## More

- [Plan](docs/plan.md)
- [How the audio works](docs/audio.md)
- [Standards](docs/standards.md)
- [Requirements](IMPLEMENTATION.md)
