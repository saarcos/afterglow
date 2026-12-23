import { expect, test, type Page } from "@playwright/test";
import { build } from "esbuild";
import type { EffectEngine } from "@/audio/effect-engine";
import type { EffectSettings } from "@/core/effect-settings";
import { BUILT_IN_PRESETS } from "@/core/presets";

interface RenderOptions {
  settings: EffectSettings;
  frequencyHz: number;
  amplitude: number;
  toggles: { at: number; enabled: boolean }[];
}

interface Measurements {
  peak: number;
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

const EXTREME: EffectSettings = {
  ...SLOWED_REVERB,
  bass: { gainDb: 18, frequencyHz: 200 },
  reverb: { ...SLOWED_REVERB.reverb, mix: 1, tailSeconds: 6 },
};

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
  return page.evaluate(async ({ settings, frequencyHz, amplitude, toggles }) => {
    const { Afterglow } = globalThis as unknown as BundledEngine;
    const context = new OfflineAudioContext(2, 48_000 * 4, 48_000);
    const engine = new Afterglow.EffectEngine(context, settings);
    const tone = new OscillatorNode(context, { frequency: frequencyHz });
    tone.connect(new GainNode(context, { gain: amplitude })).connect(engine.input);
    tone.start(0);
    tone.stop(3);
    const scheduled = toggles.map(async ({ at, enabled }) => {
      await context.suspend(at);
      engine.setEnabled(enabled);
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
    return {
      peak: samples.reduce((highest, sample) => Math.max(highest, Math.abs(sample)), 0),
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
    toggles: [],
  });
  expect(result.peak).toBeCloseTo(0.5, 3);
  expect(result.tailRms).toBe(0);
});

test("boosts the bass more than the rest", async ({ page }) => {
  const withoutReverb = {
    settings: { ...SLOWED_REVERB, reverb: { ...SLOWED_REVERB.reverb, mix: 0 } },
    amplitude: 0.1,
    toggles: [{ at: 0, enabled: true }],
  };
  const low = await render(page, { ...withoutReverb, frequencyHz: 50 });
  const high = await render(page, { ...withoutReverb, frequencyHz: 2000 });
  expect(low.rms).toBeGreaterThan(high.rms * 1.5);
});

test("keeps sounding after the source stops because of the reverb", async ({ page }) => {
  const result = await render(page, {
    settings: SLOWED_REVERB,
    frequencyHz: 440,
    amplitude: 0.1,
    toggles: [{ at: 0, enabled: true }],
  });
  expect(result.tailRms).toBeGreaterThan(0.0005);
});

for (const frequencyHz of [50, 120, 1000]) {
  test(`does not clip with extreme settings at ${frequencyHz} Hz`, async ({ page }) => {
    const result = await render(page, {
      settings: EXTREME,
      frequencyHz,
      amplitude: 1,
      toggles: [{ at: 0, enabled: true }],
    });
    expect(result.peak).toBeLessThan(1);
  });
}

test("toggles without clicks", async ({ page }) => {
  const tone = { settings: SLOWED_REVERB, frequencyHz: 220, amplitude: 0.5 };
  const steady = await render(page, { ...tone, toggles: [] });
  const toggled = await render(page, {
    ...tone,
    toggles: [
      { at: 1, enabled: true },
      { at: 2, enabled: false },
    ],
  });
  expect(toggled.sharpestTurn).toBeLessThan(steady.sharpestTurn * 2);
});
