export interface ImpulseResponseOptions {
  sampleRate: number;
  tailSeconds: number;
  brightnessHz: number;
  seed: number;
}

const ATTACK_SECONDS = 0.008;
const DECAY_TO_60_DB = Math.log(1000);

function createNoise(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state / 2 ** 32) * 2 - 1;
  };
}

export function createImpulseResponse({
  sampleRate,
  tailSeconds,
  brightnessHz,
  seed,
}: ImpulseResponseOptions): Float32Array<ArrayBuffer> {
  const samples = new Float32Array(Math.ceil(sampleRate * tailSeconds));
  const nextNoise = createNoise(seed);
  const smoothing = 1 - Math.exp((-2 * Math.PI * brightnessHz) / sampleRate);
  let filtered = 0;

  for (let index = 0; index < samples.length; index += 1) {
    const seconds = index / sampleRate;
    filtered += smoothing * (nextNoise() - filtered);
    const attack = Math.min(1, seconds / ATTACK_SECONDS);
    const decay = Math.exp((-DECAY_TO_60_DB * seconds) / tailSeconds);
    samples[index] = filtered * attack * decay;
  }

  return samples;
}
