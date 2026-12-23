# How the audio works

## The idea

The Web Audio API works like a chain of guitar pedals. Sound comes in on one side, goes through boxes called nodes and comes out of the speakers. Each node does one thing.

```
                 ┌──────────────── original ───────────────────────────┐
video ─► input ──┤                                                     ├─► speakers
                 └► headroom ─► bass ─┬─► direct ─────────┬─► limiter ─┘
                                      └► delay ► reverb ──┘
```

Both paths are always connected. Turning the effect on lowers the volume of the original path and raises the processed one. See `src/audio/effect-engine.ts`.

## The concepts

**Samples.** Digital audio is a list of numbers, about 48,000 per second, between -1 and 1. An effect is an operation on that list.

**Speed and pitch.** A record that spins slower sounds deeper. That is *slowed*: less speed, with the pitch tied to it. *Nightcore* is the opposite. At 0.85x the pitch drops by almost 3 semitones. Browsers correct the pitch when the speed changes, so we turn that off with `preservesPitch = false`. The `<video>` does this, not the chain of nodes, which is why it lives in `src/youtube/player-effect.ts`.

**Hz and decibels.** Hz say how low or high a sound is: a bass sits around 50 to 200 Hz, and the shine of cymbals is above 5,000. Decibels measure volume: +6 dB doubles the signal.

**Bass boost.** A *low shelf* filter raises everything below a frequency and leaves the rest alone. We use +6 dB below about 110 Hz.

**Reverb.** It is the echo of a room. Clap in a church and record what keeps ringing, and you have its *impulse response*. A node called a *convolver* applies that recording to every sample of the song. We build ours from noise that fades away, in `src/core/impulse-response.ts`:

- *Tail*: how long it takes to fade. Now 2.8 seconds.
- *Pre-delay*: the pause before the echo. It keeps the voice clear. Now 25 ms.
- *Brightness*: how much treble the echo has. Less sounds warmer.
- *Mix*: how much echo you hear compared to the direct sound. Now 35%.

**Limiter.** If the sum of the effects goes past 1, the sound is cut off and breaks up. The limiter lowers the volume at the peaks. The *headroom* at the start lowers the signal a little so the limiter has less to do.

**Ramps.** A sudden jump in volume is heard as a click. That is why every change is spread over a few hundredths of a second.

## Chrome's rules

- Audio can only start after a click or a key press. The shortcut does that job.
- A `<video>` is connected to the chain once and never goes back to its normal output. Turning the effect off means using the chain's original path.

## Experiment

Change one value at a time in `src/core/effect-settings.ts`, build, reload the extension and the page, and compare:

| Try | What you will notice |
|---|---|
| `playbackRate` at 0.75 and then 1.25 | From very slow to nightcore |
| `keepPitch: true` | Slower, but with the voice at its own pitch |
| `mix` at 0.1 and then 0.7 | From a small room to sounding far away |
| `tailSeconds` at 0.8 and then 6 | From a bedroom to a cathedral |
| `gainDb` at 0 and then 12 | No bass boost, and too much of it |
