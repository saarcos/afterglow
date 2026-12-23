# How the audio works

## The idea

The Web Audio API works like a chain of guitar pedals. Sound comes in on one side, goes through boxes called nodes and comes out of the speakers. Each node does one thing.

```
                 ┌──────────────── original ───────────────────────────┐
video ─► input ──┤                                                     ├─► speakers
                 └► headroom ► bass ► saturation ► treble ─┐           │
                    ┌──────────────────────────────────────┘           │
                    ├─► direct ─────────┬─► output volume ─► limiter ──┘
                    └─► delay ► reverb ─┘
```

Both paths are always connected. Turning the effect on lowers the volume of the original path and raises the processed one. See `src/audio/effect-engine.ts`.

The settings can change while the music plays: `EffectEngine.update` receives the new ones and moves each node to its new value.

## The concepts

**Samples.** Digital audio is a list of numbers, about 48,000 per second, between -1 and 1. An effect is an operation on that list.

**Speed and pitch.** A record that spins slower sounds deeper. That is *slowed*: less speed, with the pitch tied to it. *Nightcore* is the opposite. At 0.85x the pitch drops by almost 3 semitones. Browsers correct the pitch when the speed changes, so we turn that off with `preservesPitch = false`. The `<video>` does this, not the chain of nodes, which is why it lives in `src/youtube/player-effect.ts`.

**Hz and decibels.** Hz say how low or high a sound is: a bass sits around 50 to 200 Hz, and the shine of cymbals is above 5,000. Decibels measure volume: +6 dB doubles the signal.

**Bass boost.** A *low shelf* filter raises everything below a frequency and leaves the rest alone. Slowed + reverb uses +6 dB below about 110 Hz.

The change is gradual, so at the chosen frequency itself only half of the boost arrives. Small speakers barely play anything below 100 Hz: what you hear as bass there is mostly between 100 and 250 Hz. That is why Bass boosted reaches higher, up to about 180 Hz. With 100 Hz it sounded almost like the original.

**Saturation.** Raise a wave until it no longer fits and cut whatever sticks out: its round tips become flat. That is *clipping*. The flat tips add new, higher sounds that were not in the song, called *harmonics*, and the ear hears them as something breaking. It is the sound of bass boosted memes. It is normally a fault, so here it is a separate control that starts at 0%.

- It comes after the bass boost, so the bass is what breaks, and before the treble filter, which can soften the result.
- Bass alone cannot do it: the limiter lowers the volume at the peaks precisely so that nothing breaks. Saturation cuts the wave before it reaches the limiter.
- The cut wave is turned down again. At 70% it measures less than Bass boosted, although it feels harsher.
- YouTube's volume is applied before our effects, and the cut always comes out at the same level, so turning YouTube down would barely make it quieter. We raise the song by what YouTube lowered, cut it and lower it again. That way the volume changes how loud it is and not how broken it sounds.
- At 0% the sound takes a path without the cut, so the other presets do not change. See `src/audio/saturator.ts`.

**Reverb.** It is the echo of a room. Clap in a church and record what keeps ringing, and you have its *impulse response*. A node called a *convolver* applies that recording to every sample of the song. We build ours from noise that fades away, in `src/core/impulse-response.ts`:

- *Tail*: how long it takes to fade. Now 2.8 seconds.
- *Pre-delay*: the pause before the echo. It keeps the voice clear. Now 25 ms.
- *Brightness*: how much treble the echo has. Less sounds warmer.
- *Mix*: how much echo you hear compared to the direct sound. Now 35%. In the popup it is the **Reverb** control.

**Limiter.** If the sum of the effects goes past 1, the sound is cut off and breaks up. The limiter lowers the volume at the peaks. The *headroom* at the start lowers the signal a little so the limiter has less to do. The output volume comes before the limiter, so raising it cannot distort.

Chrome's limiter has two surprises, both solved in `src/audio/limiter.ts`:

- It raises the volume on its own, even when it has nothing to limit. We subtract that same amount afterwards.
- It reacts a little late, so the start of a very loud sound slips past. A second limiter in a row catches what the first one lets through.

It only acts in the last half decibel before the maximum, so the Original preset sounds like the untouched video.

**Treble filter.** A *low-pass* filter keeps what is below a frequency and fades out what is above it. With the cutoff low, the song sounds like an old tape or music from the next room. At 20,000 Hz it is open: almost nobody hears beyond that.

**Hearing frequencies.** The ear compares frequencies by proportion: going from 500 to 1,000 Hz feels as big as going from 5,000 to 10,000. Each doubling is an *octave*. The controls in Hz give every octave the same travel, so the change you hear is even along the whole slider. With equal steps in Hz, almost everything audible would be squeezed into one end. See `src/core/parameter-slider.ts`.

**Neutral value.** The value at which a parameter leaves the song alone: 1x speed, 0 dB of bass, 0% reverb mix. A saved setting that lacks a parameter gets its neutral value, so adding parameters later does not change how old presets sound. Some parameters only matter when another one is active, such as the reverb tail, and there the neutral value is just a sensible starting point. See `src/core/effect-settings.ts`.

**Preset.** A name for a complete set of values. It adds no effect of its own: it only moves all the controls at once. See `src/core/presets.ts`.

**Ramps.** A sudden jump in volume is heard as a click. That is why every change is spread over a few hundredths of a second.

**Changing the reverb live.** A volume can move little by little, but the reverb's tail is a finished recording and cannot be stretched while it plays. When its length, pre-delay or brightness changes, another reverb is built and *crossfaded*: one fades out while the other fades in. While that happens, only the latest requested value is remembered, so dragging a slider does not build a reverb for every step. The mix is just a volume, so it uses a normal ramp. See `src/audio/reverb.ts`.

## The landscape in the popup

The drawing at the top of the popup is a graph of the settings. It does not listen to the song.

- **The horizon is a frequency response.** That is a graph of how much each frequency goes up or down, with the lowest sounds on the left and the highest on the right. **Bass** raises the hills on the left, **Below** says how far they reach and **Treble** lowers the land on the right. The line uses the same formulas as the filters in the engine. See `src/core/tone-curve.ts`.
- **The jagged edge is the saturation.** The more the song breaks up, the sharper the hills.
- **The sun is the speed.** It climbs as the song gets faster.
- **The copies of the sun are the echo.** **Reverb** makes them stronger, **Tail** spreads them out, **Pre-delay** separates the first one from the sun and **Brightness** keeps them from shrinking. Their positions are chosen to be easy to read, not to scale. See `src/core/landscape.ts`.
- **Volume** and **Keep pitch** do not change the drawing.

## Chrome's rules

- Audio can only start after a click or a key press. The shortcut does that job, and so does the switch in the popup: Chrome passes the click along with the message to the active tab. If the effect is on but the page has not been clicked yet, the video keeps its normal sound and speed until it is. The exception is a video that Chrome already lets play aloud, because the same permission covers our audio. See `src/youtube/user-gesture.ts`.
- A `<video>` is connected to the chain once and never goes back to its normal output. Turning the effect off means using the chain's original path.

## Ads, live streams and YouTube's speed menu

`src/youtube/player-video.ts` detects what is playing and `src/youtube/player-effect.ts` decides what to do with it. The chain of nodes does not know that YouTube exists.

- **Ads** use the original path at 1x. The video stays connected to the chain, as when the effect is off.
- **Live streams** keep the reverb, the bass and the filter, but play at 1x. A live stream arrives at the speed at which it happens: playing it faster uses up what has arrived and it stops to load, and playing it slower leaves you further and further behind.
- **YouTube's speed menu** wins for the video where it is used. YouTube also changes the speed by itself while it loads a video, so a change only counts as yours once the video has started playing.

## Experiment

Turn the effect on, choose **Slowed + reverb** in the popup, and move one control at a time while the song plays:

| Try | What you will notice |
|---|---|
| **Speed** at 0.75x and then 1.25x | From very slow to nightcore |
| **Keep pitch** | Slower, but with the voice at its own pitch |
| **Reverb** at 10% and then 70% | From a small room to sounding far away |
| **Tail** at 0.8 s and then 6 s | From a bedroom to a cathedral |
| **Bass** at 0 dB and then +12 dB | No bass boost, and too much of it |
| **Saturation** at 10% and then 100%, with **Bass** at +15 dB | From a rough edge to a blown speaker |
| **Treble** near 1 kHz | Music from the next room |
