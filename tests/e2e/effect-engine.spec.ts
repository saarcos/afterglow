import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import type { EffectEngine } from "@/audio/effect-engine";
import type { EffectSettings } from "@/core/effect-settings";
import { EFFECT_PARAMETERS, NEUTRAL_SETTINGS } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";

interface RenderOptions {
  settings: EffectSettings;
  frequencyHz: number;
  amplitude: number;
  changes: { at: number; enabled?: boolean; settings?: EffectSettings }[];
}

interface Measurements {
  peak: number;
  steadyPeak: number;
  rms: number;
  sharpestTurn: number;
  tailRms: number;
}

interface BundledEngine {
  Afterglow: {
    EffectEngine: new (context: BaseAudioContext, settings: EffectSettings) => EffectEngine;
  };
}

const SLOWED_REVERB = BUILT_IN_PRESETS.slowedReverb.settings;

const { bass, reverb, saturation, treble, outputGainDb } = EFFECT_PARAMETERS;
const LOUDEST: EffectSettings = {
  ...NEUTRAL_SETTINGS,
  bass: { gainDb: bass.gainDb.max, frequencyHz: bass.frequencyHz.max },
  outputGainDb: outputGainDb.max,
};
const LOUDEST_REVERB = {
  mix: reverb.mix.max,
  tailSeconds: reverb.tailSeconds.max,
  preDelaySeconds: reverb.preDelaySeconds.max,
  brightnessHz: reverb.brightnessHz.max,
};
const EXTREMES: Record<string, EffectSettings> = {
  "without reverb": LOUDEST,
  "with half reverb": { ...LOUDEST, reverb: { ...LOUDEST_REVERB, mix: 0.5 } },
  "with full reverb": { ...LOUDEST, reverb: LOUDEST_REVERB },
  "with slight saturation": { ...LOUDEST, saturation: 0.01 },
  "with full saturation": { ...LOUDEST, saturation: saturation.max },
  "with full saturation and reverb": {
    ...LOUDEST,
    saturation: saturation.max,
    reverb: LOUDEST_REVERB,
  },
};

const BOOSTED: EffectSettings = { ...NEUTRAL_SETTINGS, bass: { gainDb: 12, frequencyHz: 60 } };
const REVERBERANT: EffectSettings = {
  ...NEUTRAL_SETTINGS,
  reverb: { ...NEUTRAL_SETTINGS.reverb, mix: 0.5 },
};

function withReverb(change: Partial<EffectSettings["reverb"]>): EffectSettings {
  return { ...REVERBERANT, reverb: { ...REVERBERANT.reverb, ...change } };
}

interface ParameterChange {
  parameter: string;
  from: EffectSettings;
  to: EffectSettings;
  frequencyHz: number;
}

const PARAMETER_CHANGES: ParameterChange[] = [
  {
    parameter: "bass gain",
    from: NEUTRAL_SETTINGS,
    to: { ...NEUTRAL_SETTINGS, bass: { ...NEUTRAL_SETTINGS.bass, gainDb: bass.gainDb.max } },
    frequencyHz: 220,
  },
  {
    parameter: "bass frequency",
    from: BOOSTED,
    to: { ...BOOSTED, bass: { ...BOOSTED.bass, frequencyHz: bass.frequencyHz.max } },
    frequencyHz: 220,
  },
  {
    parameter: "saturation",
    from: NEUTRAL_SETTINGS,
    to: { ...NEUTRAL_SETTINGS, saturation: saturation.max },
    frequencyHz: 220,
  },
  {
    parameter: "reverb mix",
    from: NEUTRAL_SETTINGS,
    to: withReverb({ mix: reverb.mix.max }),
    frequencyHz: 220,
  },
  {
    parameter: "reverb tail",
    from: REVERBERANT,
    to: withReverb({ tailSeconds: reverb.tailSeconds.min }),
    frequencyHz: 220,
  },
  {
    parameter: "reverb pre-delay",
    from: REVERBERANT,
    to: withReverb({ preDelaySeconds: reverb.preDelaySeconds.max }),
    frequencyHz: 220,
  },
  {
    parameter: "reverb brightness",
    from: REVERBERANT,
    to: withReverb({ brightnessHz: reverb.brightnessHz.min }),
    frequencyHz: 3000,
  },
  {
    parameter: "treble cutoff",
    from: NEUTRAL_SETTINGS,
    to: { ...NEUTRAL_SETTINGS, treble: { cutoffHz: treble.cutoffHz.min } },
    frequencyHz: 1000,
  },
  {
    parameter: "output volume",
    from: NEUTRAL_SETTINGS,
    to: { ...NEUTRAL_SETTINGS, outputGainDb: outputGainDb.min },
    frequencyHz: 220,
  },
];

const CHANGE_TIMES = [0.9, 1.4013, 1.9027, 2.4041];
const AUDIBLE_JUMP = 0.01;

async function loadEngine(page: Page): Promise<void> {
  const bundle = await build({
    entryPoints: ["src/audio/effect-engine.ts"],
    bundle: true,
    write: false,
    format: "iife",
    globalName: "Afterglow",
  });
  await page.addScriptTag({ content: bundle.outputFiles[0]?.text ?? "" });
}

function render(page: Page, options: RenderOptions): Promise<Measurements> {
  return page.evaluate(async ({ settings, frequencyHz, amplitude, changes }) => {
    const { Afterglow } = globalThis as unknown as BundledEngine;
    const context = new OfflineAudioContext(2, 48_000 * 4, 48_000);
    const engine = new Afterglow.EffectEngine(context, settings);
    const tone = new OscillatorNode(context, { frequency: frequencyHz });
    tone.connect(new GainNode(context, { gain: amplitude })).connect(engine.input);
    tone.start(0);
    tone.stop(3);
    const scheduled = changes.map(async ({ at, enabled, settings: updated }) => {
      await context.suspend(at);
      if (enabled !== undefined) engine.setEnabled(enabled);
      if (updated) engine.update(updated);
      await context.resume();
    });
    const rendered = await context.startRendering();
    await Promise.all(scheduled);

    const samples = rendered.getChannelData(0);
    const rms = (from: number, to: number) => {
      const slice = samples.subarray(from * 48_000, to * 48_000);
      return Math.sqrt(slice.reduce((total, sample) => total + sample ** 2, 0) / slice.length);
    };
    let sharpestTurn = 0;
    for (let index = 4800; index < 48_000 * 2.9; index += 1) {
      const turn =
        (samples[index + 1] ?? 0) - 2 * (samples[index] ?? 0) + (samples[index - 1] ?? 0);
      sharpestTurn = Math.max(sharpestTurn, Math.abs(turn));
    }
    const peak = (from: number, to: number) =>
      samples
        .subarray(from * 48_000, to * 48_000)
        .reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0);
    return {
      peak: peak(0, 4),
      steadyPeak: peak(2, 2.9),
      rms: rms(2, 2.9),
      sharpestTurn,
      tailRms: rms(3.1, 3.5),
    };
  }, options);
}

test.beforeEach(async ({ page }) => {
  await loadEngine(page);
});

test("leaves the original sound untouched while disabled", async ({ page }) => {
  const result = await render(page, {
    settings: SLOWED_REVERB,
    frequencyHz: 440,
    amplitude: 0.5,
    changes: [],
  });
  expect(result.peak).toBeCloseTo(0.5, 3);
  expect(result.tailRms).toBe(0);
});

test("boosts the bass more than the rest", async ({ page }) => {
  const withoutReverb = {
    settings: { ...SLOWED_REVERB, reverb: { ...SLOWED_REVERB.reverb, mix: 0 } },
    amplitude: 0.1,
    changes: [{ at: 0, enabled: true }],
  };
  const low = await render(page, { ...withoutReverb, frequencyHz: 50 });
  const high = await render(page, { ...withoutReverb, frequencyHz: 2000 });
  expect(low.rms).toBeGreaterThan(high.rms * 1.5);
});

test("makes the Bass boosted preset audible on small speakers", async ({ page }) => {
  const { settings } = BUILT_IN_PRESETS.bassBoosted;
  const gainAt = async (frequencyHz: number) => {
    const tone = { settings, frequencyHz, amplitude: 0.02 };
    const original = await render(page, { ...tone, changes: [] });
    const boosted = await render(page, { ...tone, changes: [{ at: 0, enabled: true }] });
    return boosted.rms / original.rms;
  };
  expect(await gainAt(150)).toBeGreaterThan(1.8);
  expect(await gainAt(1000)).toBeGreaterThan(0.8);
});

test("flattens the wave with the Saturated preset without making it louder", async ({ page }) => {
  const tone = { frequencyHz: 60, amplitude: 0.9, changes: [{ at: 0, enabled: true }] };
  const clean = await render(page, { ...tone, settings: BUILT_IN_PRESETS.bassBoosted.settings });
  const saturated = await render(page, { ...tone, settings: BUILT_IN_PRESETS.saturated.settings });
  expect(clean.rms / clean.steadyPeak).toBeLessThan(0.75);
  expect(saturated.rms / saturated.steadyPeak).toBeGreaterThan(0.9);
  expect(saturated.rms).toBeLessThan(clean.rms);
});

test("keeps sounding after the source stops because of the reverb", async ({ page }) => {
  const result = await render(page, {
    settings: SLOWED_REVERB,
    frequencyHz: 440,
    amplitude: 0.1,
    changes: [{ at: 0, enabled: true }],
  });
  expect(result.tailRms).toBeGreaterThan(0.0005);
});

for (const [name, settings] of Object.entries(EXTREMES)) {
  for (const frequencyHz of [50, 120, 1000]) {
    test(`does not clip at the extremes ${name} at ${frequencyHz} Hz`, async ({ page }) => {
      const result = await render(page, {
        settings,
        frequencyHz,
        amplitude: 1,
        changes: [{ at: 0, enabled: true }],
      });
      expect(result.peak).toBeLessThan(1);
    });
  }
}

for (const { frequencyHz, amplitude } of [
  { frequencyHz: 50, amplitude: 0.9 },
  { frequencyHz: 440, amplitude: 0.1 },
  { frequencyHz: 440, amplitude: 0.9 },
  { frequencyHz: 15_000, amplitude: 0.5 },
]) {
  test(`sounds like the original when neutral at ${frequencyHz} Hz and ${amplitude}`, async ({
    page,
  }) => {
    const tone = { settings: NEUTRAL_SETTINGS, frequencyHz, amplitude };
    const original = await render(page, { ...tone, changes: [] });
    const neutral = await render(page, { ...tone, changes: [{ at: 0, enabled: true }] });
    expect(neutral.rms / original.rms).toBeCloseTo(1, 2);
    expect(neutral.peak / original.peak).toBeCloseTo(1, 2);
  });
}

for (const { parameter, from, to, frequencyHz } of PARAMETER_CHANGES) {
  test(`changes the ${parameter} live`, async ({ page }) => {
    const tone = { frequencyHz, amplitude: 0.1 };
    const start = { at: 0, enabled: true };
    const before = await render(page, { ...tone, settings: from, changes: [start] });
    const expected = await render(page, { ...tone, settings: to, changes: [start] });
    const updated = await render(page, {
      ...tone,
      settings: from,
      changes: [start, { at: 0.1, settings: to }],
    });
    expect(Math.abs(expected.rms / before.rms - 1)).toBeGreaterThan(0.03);
    expect(Math.abs(updated.rms / expected.rms - 1)).toBeLessThan(0.02);
  });

  test(`changes the ${parameter} without clicks`, async ({ page }) => {
    const tone = { frequencyHz: 220, amplitude: 0.5 };
    const start = { at: 0, enabled: true };
    const before = await render(page, { ...tone, settings: from, changes: [start] });
    const after = await render(page, { ...tone, settings: to, changes: [start] });
    const changed = await render(page, {
      ...tone,
      settings: from,
      changes: [
        start,
        ...CHANGE_TIMES.map((at, index) => ({ at, settings: index % 2 === 0 ? to : from })),
      ],
    });
    const steady = Math.max(before.sharpestTurn, after.sharpestTurn);
    expect(changed.sharpestTurn - steady).toBeLessThan(tone.amplitude * AUDIBLE_JUMP);
  });
}

test("ends on the last reverb while dragging its control", async ({ page }) => {
  const tone = { frequencyHz: 220, amplitude: 0.1 };
  const start = { at: 0, enabled: true };
  const last = withReverb({ tailSeconds: reverb.tailSeconds.min });
  const drag = Array.from({ length: 20 }, (_, step) => ({
    at: 0.1 + step * 0.015,
    settings: withReverb({ tailSeconds: reverb.tailSeconds.max - step * 0.2 }),
  }));
  const expected = await render(page, { ...tone, settings: last, changes: [start] });
  const dragged = await render(page, {
    ...tone,
    settings: REVERBERANT,
    changes: [start, ...drag, { at: 0.45, settings: last }],
  });
  expect(Math.abs(dragged.rms / expected.rms - 1)).toBeLessThan(0.02);
  expect(Math.abs(dragged.tailRms / expected.tailRms - 1)).toBeLessThan(0.05);
});

test("toggles without clicks", async ({ page }) => {
  const tone = { settings: SLOWED_REVERB, frequencyHz: 220, amplitude: 0.5 };
  const steady = await render(page, { ...tone, changes: [] });
  const toggled = await render(page, {
    ...tone,
    changes: [
      { at: 1, enabled: true },
      { at: 2, enabled: false },
    ],
  });
  expect(toggled.sharpestTurn).toBeLessThan(steady.sharpestTurn * 2);
});
