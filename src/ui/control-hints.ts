export const CONTROL_HINTS = {
  speed: "Speed: the sun climbs as the song gets faster.",
  bass: "Bass: raises the hills on the left. Drums hit harder.",
  below: "Below: how far those bass hills reach.",
  saturation: "Saturation: turns the hills jagged. Sound breaks up.",
  treble: "Treble: lowers the land on the right. Sound gets softer.",
  volume: "Volume: how loud everything comes out.",
  reverb: "Reverb: how strongly the sun leaves echoes behind.",
  tail: "Tail: how far the echoes travel before they fade.",
  preDelay: "Pre-delay: the gap before the first echo.",
  brightness: "Brightness: how clear or how muffled the echoes are.",
};

export type ControlName = keyof typeof CONTROL_HINTS;
