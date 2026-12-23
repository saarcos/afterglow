import { describe, expect, it } from "vitest";
import { createImpulseResponse } from "@/core/impulse-response";

const OPTIONS = { sampleRate: 48_000, tailSeconds: 2, brightnessHz: 5000, seed: 1 };

function energy(samples: Float32Array): number {
  return samples.reduce((total, sample) => total + sample ** 2, 0);
}

function roughness(samples: Float32Array): number {
  const steps = samples.map((sample, index) => sample - (samples[index - 1] ?? 0));
  return energy(steps) / energy(samples);
}

describe("createImpulseResponse", () => {
  it("lasts as long as the requested tail", () => {
    expect(createImpulseResponse(OPTIONS)).toHaveLength(96_000);
  });

  it("starts from silence and fades away", () => {
    const samples = createImpulseResponse(OPTIONS);
    const early = energy(samples.subarray(0, 9600));
    const late = energy(samples.subarray(-9600));
    expect(samples[0]).toBeCloseTo(0, 10);
    expect(late).toBeLessThan(early / 10_000);
  });

  it("sounds darker with a lower brightness", () => {
    const dark = createImpulseResponse({ ...OPTIONS, brightnessHz: 1000 });
    const bright = createImpulseResponse({ ...OPTIONS, brightnessHz: 10_000 });
    expect(roughness(dark)).toBeLessThan(roughness(bright));
  });

  it("differs between seeds and repeats for the same seed", () => {
    const first = createImpulseResponse(OPTIONS);
    expect(createImpulseResponse(OPTIONS)).toEqual(first);
    expect(createImpulseResponse({ ...OPTIONS, seed: 2 })).not.toEqual(first);
  });
});
