// Tailao Storm Lantern Run — shared tuning for the night sortie.
// Round two is a different flight from the dawn run: the same granite
// coast after dark, under a rising moon, with a storm cell building over
// the bay. Every number the flight model, renderer and HUD must agree
// on lives here, so a balance tweak never hunts through drawing code.

export const GAME_TITLE = 'TAILAO STORM LANTERN RUN';
export const GAME_SUBTITLE = 'Lantern gates over moonlit granite — home before the storm';

export const WORLD = {
  // North is -z. The sea opens to the east (+x), ridges rise to the west.
  coastX: 2600,
  viewDistance: 5600,
  ridgeHeight: 640,
  valleyFloor: 80,
  fogNear: 700,
  // The moon rides high in the south-east; its light is cool and low.
  moonAzimuth: 0.95,
  moonElevation: 0.42,
};

export const PLANE = {
  startPos: { x: -1650, y: 700, z: -2900 },
  startHeading: 0.34,
  startSpeed: 66,
  minSpeed: 27,
  maxSpeed: 122,
  stallSpeed: 31,
  cruiseThrottle: 0.55,
  climbRate: 15,
  sinkRate: 9,
  turnRate: 0.6,
  maxBank: 1.05,
  maxPitch: 0.52,
  fuelSeconds: 460,
};

export const COURSE = {
  ringCount: 14,
  ringRadius: 48,
  parTime: 175,
  runwayLength: 920,
  runwayWidth: 48,
  touchdownSpeedMax: 60,
  touchdownSinkMax: 6.5,
};

// The night's extra rules, new in this round:
// - Lanterns: paper lanterns strung between the gates. Fly through the
//   glow of one to collect it; each is worth 40 points and a sip of
//   extra time on the clock display (morale, not fuel).
// - Storm cells: three rain shafts over the bay and the terraces. Inside
//   one the air shakes hard, the wind shoves sideways and visibility
//   drops — but threading a cell cleanly pays a 75-point storm bonus.
// - The lighthouse on the headland sweeps its beam across the approach;
//   its flash on the HUD compass marks the runway bearing.
export const NIGHT = {
  lanternCount: 16,
  lanternRadius: 55,
  lanternScore: 40,
  stormScore: 75,
  stormShake: 0.05,
  rainAlpha: 0.5,
};

export const VIEW = {
  fieldOfView: 1.18,
  chaseDistance: 27,
  chaseHeight: 8,
  horizonLift: 0.05,
};

export const PALETTE = {
  skyTop: '#060d24',
  skyMid: '#14294d',
  skyGlow: '#3d5a80',
  moonCore: '#f4f7ff',
  graniteLit: '#5d6d85',
  graniteShade: '#232c3d',
  teaGreen: '#1d3a2e',
  teaPale: '#2e5d43',
  riverBlue: '#274b66',
  seaBlue: '#16324e',
  mist: 'rgba(160,190,230,0.35)',
  ringGold: '#ffb454',
  ringDone: '#6ee7a0',
  lantern: '#ff9d45',
  storm: '#8fb8ff',
  hud: '#d9e8ff',
  hudGreen: '#7dffb0',
  hudAmber: '#ffb454',
  hudRed: '#ff6b5e',
  panel: 'rgba(6,14,28,0.8)',
  ink: '#0a1626',
};

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export function wrapAngle(angle) {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function headingDegrees(heading) {
  const deg = Math.round((heading * 180) / Math.PI) % 360;
  return (deg + 360) % 360;
}

export function knots(metresPerSecond) {
  return Math.round(metresPerSecond * 1.94384);
}

export function feet(metres) {
  return Math.round(metres * 3.28084);
}
