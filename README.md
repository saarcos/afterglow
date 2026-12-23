# Afterglow

A Chrome extension that applies audio effects to YouTube in real time. It is an early version, not published yet.

## Try it

1. Run `npm install` and `npm run build`, which creates the `dist` folder.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and choose the `dist` folder.
4. Open or reload a YouTube video and click the Afterglow icon in the toolbar. Turn the effect on, choose a preset and move the controls while the music plays.
5. On the page, `Alt+A` turns the effect on and off, and `Alt+S` goes through the presets.

The effect plays only in the tabs where you turn it on, and each tab can use different settings. The last settings are remembered as the starting point for new tabs. A page always loads with the effect off.

After rebuilding, reload the extension in `chrome://extensions` and the YouTube page too.

## More

- [Plan](docs/plan.md)
- [How the audio works](docs/audio.md)
- [Standards](docs/standards.md)
- [Requirements](IMPLEMENTATION.md)
