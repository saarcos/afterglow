const THRESHOLD_DB = -0.5;
const RATIO = 20;
const STAGES = 2;
const MAKEUP_EXPONENT = 0.6;
const MAKEUP_DB = -THRESHOLD_DB * (1 - 1 / RATIO) * MAKEUP_EXPONENT;

export function connectLimiter(source: AudioNode): AudioNode {
  let output = source;
  for (let stage = 0; stage < STAGES; stage += 1) {
    const compressor = new DynamicsCompressorNode(source.context, {
      threshold: THRESHOLD_DB,
      knee: 0,
      ratio: RATIO,
      attack: 0.001,
      release: 0.15,
    });
    const makeupRemoval = new GainNode(source.context, { gain: 10 ** (-MAKEUP_DB / 20) });
    output = output.connect(compressor).connect(makeupRemoval);
  }
  return output;
}
