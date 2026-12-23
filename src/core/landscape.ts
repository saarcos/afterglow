import { EFFECT_PARAMETERS, type EffectSettings } from "@/core/effect-settings";
import { calculateToneGainDb } from "@/core/tone-curve";

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Sun extends Point {
  readonly radius: number;
  readonly opacity: number;
}

export interface Landscape {
  readonly ridge: readonly Point[];
  readonly suns: readonly Sun[];
}

export const LANDSCAPE_WIDTH = 328;

const RIDGE_SEGMENTS = 80;
const RIDGE_BASE_Y = 88;
const RIDGE_UNITS_PER_DB = 1.1;
const DEEPEST_VISIBLE_CUT_DB = -14;
const JAG_HEIGHT_AT_FULL_SATURATION = 5;
const LOWEST_AUDIBLE_HZ = 20;
const AUDIBLE_RANGE_RATIO = 1000;

const SUN_X = 74;
const SUN_RADIUS = 21;
const SUN_Y_AT_NORMAL_SPEED = 62;
const SUN_CLIMB_PER_SPEED = 30;

const ECHO_COUNT = 6;
const FIRST_ECHO_OPACITY = 0.8;
const ECHO_SPACING = 10;
const ECHO_SPACING_PER_TAIL_SECOND = 5;
const ECHO_SHIFT_PER_PRE_DELAY_SECOND = 160;

export function calculateRidge(
  getGainDb: (frequencyHz: number) => number,
  saturation: number,
): readonly Point[] {
  return Array.from({ length: RIDGE_SEGMENTS + 1 }, (_, index) => {
    const progress = index / RIDGE_SEGMENTS;
    const gainDb = getGainDb(LOWEST_AUDIBLE_HZ * AUDIBLE_RANGE_RATIO ** progress);
    const undulation = Math.sin(progress * 9) * 2.5;
    const jag = index % 2 === 0 ? 0 : saturation * JAG_HEIGHT_AT_FULL_SATURATION;
    return {
      x: progress * LANDSCAPE_WIDTH,
      y:
        RIDGE_BASE_Y +
        undulation -
        jag -
        Math.max(DEEPEST_VISIBLE_CUT_DB, gainDb) * RIDGE_UNITS_PER_DB,
    };
  });
}

export function calculateLandscape(settings: EffectSettings): Landscape {
  const { playbackRate, reverb } = settings;
  const y = SUN_Y_AT_NORMAL_SPEED - (playbackRate - 1) * SUN_CLIMB_PER_SPEED;
  const echoes = Array.from({ length: ECHO_COUNT }, (_, index) =>
    calculateEcho(reverb, index + 1, y),
  );
  return {
    ridge: calculateRidge(
      (frequencyHz) => calculateToneGainDb(settings, frequencyHz),
      settings.saturation,
    ),
    suns: [...echoes.reverse(), { x: SUN_X, y, radius: SUN_RADIUS, opacity: 1 }],
  };
}

function calculateEcho(reverb: EffectSettings["reverb"], order: number, y: number): Sun {
  const { mix, tailSeconds, preDelaySeconds, brightnessHz } = reverb;
  const remaining = 1 - order / (ECHO_COUNT + 1);
  const spacing = ECHO_SPACING + tailSeconds * ECHO_SPACING_PER_TAIL_SECOND;
  return {
    x: SUN_X + preDelaySeconds * ECHO_SHIFT_PER_PRE_DELAY_SECOND + order * spacing,
    y,
    radius: SUN_RADIUS - (1 - brightnessHz / EFFECT_PARAMETERS.reverb.brightnessHz.max) * order,
    opacity: FIRST_ECHO_OPACITY * Math.sqrt(mix) * remaining ** 1.6,
  };
}
