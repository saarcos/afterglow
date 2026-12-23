import type { EffectSettings } from "@/core/effect-settings";
import {
  calculateLandscape,
  calculateRidge,
  LANDSCAPE_WIDTH,
  type Point,
} from "@/core/landscape";

const LAND_BOTTOM = 141;
const VIEW_BOX = `0 -9 ${LANDSCAPE_WIDTH} 149.4`;
const FAR_HILLS = `M0 80C50 66 92 76 140 72S236 56 ${LANDSCAPE_WIDTH} 74V${LAND_BOTTOM}H0Z`;
const FLAT_RIDGE = calculateRidge(() => 0, 0);
const MOON_CRATERS = [
  { x: 141, y: 42, radius: 4.6 },
  { x: 154, y: 52, radius: 6 },
  { x: 155, y: 38, radius: 2.8 },
  { x: 142, y: 57, radius: 2.6 },
];
const BRIGHT_STARS = [
  { x: 18, y: 34 },
  { x: 142, y: 20 },
  { x: 212, y: 28 },
  { x: 288, y: 60 },
  { x: 128, y: 72 },
];
const FAINT_STARS = [
  { x: 40, y: 62 },
  { x: 118, y: 30 },
  { x: 166, y: 74 },
  { x: 190, y: 66 },
  { x: 236, y: 50 },
  { x: 262, y: 34 },
  { x: 308, y: 30 },
  { x: 276, y: 74 },
  { x: 204, y: 46 },
  { x: 14, y: 72 },
];

interface LandscapeSceneProps {
  readonly settings: EffectSettings;
  readonly enabled: boolean;
}

export function LandscapeScene({ settings, enabled }: LandscapeSceneProps) {
  const { ridge, suns } = calculateLandscape(settings);
  const ridgePath = toPath(enabled ? ridge : FLAT_RIDGE);

  return (
    <svg className="landscape" viewBox={VIEW_BOX} aria-hidden="true">
      {enabled ? (
        suns.map(({ x, y, radius, opacity }, index) => (
          <circle key={index} className="sun" cx={x} cy={y} r={radius} opacity={opacity} />
        ))
      ) : (
        <NightSky />
      )}
      <path className="far-hills" d={FAR_HILLS} />
      <path className="land" d={`${ridgePath}V${LAND_BOTTOM}H0Z`} />
      <path className="ridge" d={ridgePath} />
    </svg>
  );
}

function NightSky() {
  return (
    <>
      {FAINT_STARS.map(({ x, y }) => (
        <circle key={`${x} ${y}`} className="faint-star" cx={x} cy={y} r={0.8} />
      ))}
      {BRIGHT_STARS.map(({ x, y }) => (
        <circle key={`${x} ${y}`} className="bright-star" cx={x} cy={y} r={1.3} />
      ))}
      <circle className="moon-glow" cx={148} cy={48} r={31} />
      <circle className="moon" cx={148} cy={48} r={20} />
      {MOON_CRATERS.map(({ x, y, radius }) => (
        <circle key={`${x} ${y}`} className="moon-crater" cx={x} cy={y} r={radius} />
      ))}
    </>
  );
}

function toPath(points: readonly Point[]): string {
  return `M${points.map(({ x, y }) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}`;
}
