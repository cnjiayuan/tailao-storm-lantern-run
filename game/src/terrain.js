// Analytic night landscape: the same granite coast flown after dark.
// Ridges inland, stepped tea slopes, a river valley running to a curving
// coast, open sea in the east — plus two features the dawn run did not
// have: Lantern Lake, a still bowl of water cupped in the terraces that
// mirrors the lanterns, and the lighthouse headland by the runway.
// Everything is a pure function of position, so every flight and every
// screenshot sees exactly the same world.

import { WORLD, clamp, smoothstep } from './config.js';

function latticeHash(ix, iz) {
  let h = Math.imul(ix, 2246822519) + Math.imul(iz, 3266489917);
  h = Math.imul(h ^ (h >>> 15), 2654435761);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967295;
}

function valueNoise(x, z) {
  const cellX = Math.floor(x);
  const cellZ = Math.floor(z);
  const fracX = x - cellX;
  const fracZ = z - cellZ;
  const easeX = fracX * fracX * (3 - 2 * fracX);
  const easeZ = fracZ * fracZ * (3 - 2 * fracZ);
  const cornerA = latticeHash(cellX, cellZ);
  const cornerB = latticeHash(cellX + 1, cellZ);
  const cornerC = latticeHash(cellX, cellZ + 1);
  const cornerD = latticeHash(cellX + 1, cellZ + 1);
  const top = cornerA + (cornerB - cornerA) * easeX;
  const bottom = cornerC + (cornerD - cornerC) * easeX;
  return top + (bottom - top) * easeZ;
}

function layeredNoise(x, z, octaves) {
  let total = 0;
  let weight = 0.5;
  let scale = 1;
  for (let i = 0; i < octaves; i += 1) {
    total += weight * valueNoise(x * scale, z * scale);
    weight *= 0.5;
    scale *= 2.11;
  }
  return total;
}

export function coastLineX(z) {
  return WORLD.coastX + Math.sin(z * 0.00042) * 900 + Math.sin(z * 0.00131 + 1.7) * 380;
}

function riverCentreX(z) {
  return -900 + Math.sin(z * 0.00055 + 0.6) * 700 + z * 0.16;
}

// Lantern Lake: a flat, dark mirror set into the terraces south-west of
// the course. The ground function presses the bowl down to water level
// so the renderer paints it as still water that catches lantern light.
export const LAKE = { x: -350, z: 2650, radius: 430, level: 118 };

export function groundHeight(x, z) {
  const inland = Math.max(0, (coastLineX(z) - x) / 5200);
  const ridgeNoise = layeredNoise(x * 0.00023 + 19.7, z * 0.00023 - 8.4, 4);
  const ridged = 1 - Math.abs(2 * ridgeNoise - 1);
  const peaks = Math.pow(ridged, 2.2) * 1720 * Math.min(1, inland * 1.5 + 0.12);
  const foothills = layeredNoise(x * 0.00085 + 3.1, z * 0.00085, 3) * 255 * Math.min(1, inland * 2.2 + 0.25);
  let height = peaks + foothills - 26;

  if (height > 40 && height < 430) {
    const terraceStep = 19;
    const snapped = Math.round(height / terraceStep) * terraceStep;
    height = height * 0.3 + snapped * 0.7;
  }

  const riverGap = Math.abs(x - riverCentreX(z));
  if (riverGap < 420 && height > 4) {
    height *= 0.25 + 0.75 * Math.min(1, riverGap / 420);
  }

  const lakeGap = Math.hypot(x - LAKE.x, z - LAKE.z);
  if (lakeGap < LAKE.radius) {
    const blend = smoothstep(LAKE.radius * 0.55, LAKE.radius, lakeGap);
    height = LAKE.level * (1 - blend) + height * blend;
  }

  const runwayGap = Math.hypot(x - 1750, z - 5050);
  if (runwayGap < 780) {
    const blend = Math.min(1, runwayGap / 780);
    height = 150 * (1 - blend * blend) + height * blend * blend;
  }

  const offshore = (x - coastLineX(z)) / 900;
  if (offshore > 0) {
    height = height * Math.max(0, 1 - offshore * 1.6) - offshore * 60;
  }
  return height;
}

export function overWater(x, z) {
  if (Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.radius * 0.8) return true;
  return groundHeight(x, z) <= 1.5;
}

// The lighthouse stands on the headland just east of the runway
// threshold; render.js sweeps its beam and hud.js marks its bearing.
export const LIGHTHOUSE = { x: 2350, z: 4650 };
LIGHTHOUSE.y = Math.max(groundHeight(LIGHTHOUSE.x, LIGHTHOUSE.z), 4) + 46;

const MOON_DIR = {
  x: Math.sin(WORLD.moonAzimuth) * Math.cos(WORLD.moonElevation),
  y: Math.sin(WORLD.moonElevation),
  z: -Math.cos(WORLD.moonAzimuth) * Math.cos(WORLD.moonElevation),
};

function blendColour(a, b, t) {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

// Moonlit ground: the dawn run's warm bands shifted into cool night
// tones. Terraces read as deep green steps, granite goes blue-grey, and
// high snowfields turn pale silver under the moon.
export function groundColour(x, z, height) {
  const probe = 42;
  const slopeX = (groundHeight(x + probe, z) - groundHeight(x - probe, z)) / (2 * probe);
  const slopeZ = (groundHeight(x, z + probe) - groundHeight(x, z - probe)) / (2 * probe);
  const normalLen = Math.hypot(slopeX, 1, slopeZ);
  const diffuse = Math.max(0, (-slopeX * MOON_DIR.x + MOON_DIR.y - slopeZ * MOON_DIR.z) / normalLen);
  const steepness = Math.min(1, Math.hypot(slopeX, slopeZ) * 1.15);

  let base;
  if (height <= 2) {
    base = [96, 96, 82];
  } else if (height < 46) {
    base = blendColour([26, 48, 36], [38, 62, 42], layeredNoise(x * 0.002, z * 0.002, 2));
  } else if (height < 430 && steepness < 0.55) {
    const band = Math.floor(height / 19) % 2;
    base = band ? [24, 56, 38] : [30, 68, 44];
    const lipPhase = 1 - Math.abs(((height / 19) % 1) - 0.5) * 2;
    base = blendColour(base, [74, 104, 62], Math.max(0, lipPhase - 0.72) * 1.4);
  } else if (height < 720) {
    base = blendColour([30, 46, 40], [56, 62, 60], steepness);
  } else {
    base = blendColour([62, 66, 74], [96, 102, 112], clamp((height - 720) / 520, 0, 1));
  }
  if (steepness > 0.62) {
    base = blendColour(base, [70, 72, 78], (steepness - 0.62) * 1.7);
  }
  if (height > 1050) {
    base = blendColour(base, [168, 178, 198], smoothstep(1050, 1350, height));
  }

  const shade = 0.3 + diffuse * 0.85;
  return [
    Math.min(255, base[0] * shade + 150 * diffuse * 0.14),
    Math.min(255, base[1] * shade + 175 * diffuse * 0.15),
    Math.min(255, base[2] * shade + 220 * diffuse * 0.2),
  ];
}
