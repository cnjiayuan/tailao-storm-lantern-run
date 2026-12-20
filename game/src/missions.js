// The night layer, new in round two: floating paper lanterns to collect
// between the gates, and three storm cells that shake the airframe and
// pay a bonus to anyone who threads one cleanly. Both systems are pure
// position functions of the course, so screenshots and real flights see
// the same sky.

import { groundHeight } from './terrain.js';
import { NIGHT } from './config.js';

// Lanterns hang in loose strings off the racing line — close enough to
// tempt a detour, far enough that chasing one costs time and fuel.
const LANTERN_PLAN = [
  [-1010, -1620, 190], [-300, -880, 160], [330, -260, 150],
  [920, 360, 140], [1080, 1010, 130], [520, 1600, 125],
  [-60, 2140, 130], [-700, 2680, 150], [-760, 3180, 165],
  [-120, 3560, 140], [480, 3860, 125], [1030, 4130, 118],
  [1420, 4460, 112], [1960, 4780, 105], [-1520, -2380, 240],
  [1520, 900, 128],
];

export function makeLanterns() {
  return LANTERN_PLAN.map(([x, z, clearance], index) => ({
    index,
    x,
    z,
    y: Math.max(groundHeight(x, z), 0) + clearance,
    radius: NIGHT.lanternRadius,
    taken: false,
    sway: index * 1.37,
  }));
}

export function lanternNear(lantern, pos) {
  if (lantern.taken) return false;
  const dx = pos.x - lantern.x;
  const dy = pos.y - lantern.y;
  const dz = pos.z - lantern.z;
  return dx * dx + dy * dy + dz * dz <= lantern.radius * lantern.radius;
}

// Storm cells: slow-drifting rain shafts. Each has a core that must not
// be entered slowly — the bonus is for crossing the core above cruise
// speed without touching the ground side of it.
const CELL_PLAN = [
  { x: 420, z: 2100, radius: 620, drift: 26 },
  { x: 1500, z: 3350, radius: 700, drift: -19 },
  { x: -1150, z: 3750, radius: 560, drift: 15 },
];

export function makeStormCells() {
  return CELL_PLAN.map((cell, index) => ({
    ...cell,
    index,
    baseX: cell.x,
    threaded: false,
    inside: false,
  }));
}

export function cellCentre(cell, time) {
  return {
    x: cell.baseX + Math.sin(time * 0.021 + cell.index * 2.1) * cell.drift * 4,
    z: cell.z + Math.cos(time * 0.017 + cell.index * 1.3) * cell.drift * 3,
  };
}

export function stormAt(cells, pos, time) {
  let worst = null;
  for (const cell of cells) {
    const centre = cellCentre(cell, time);
    const dist = Math.hypot(pos.x - centre.x, pos.z - centre.z);
    if (dist < cell.radius) {
      const depth = 1 - dist / cell.radius;
      if (!worst || depth > worst.depth) worst = { cell, depth, centre };
    }
  }
  return worst;
}

// Lightning: a deterministic flicker clock shared by the renderer (sky
// flash) and the audio (delayed thunder). Strikes cluster inside the
// cells, so the flash rate the player sees matches the weather around
// the aircraft rather than a random timer.
export function lightningAt(time) {
  const cycle = time % 11.7;
  const strike = cycle < 0.09 || (cycle > 0.16 && cycle < 0.21);
  const intensity = strike ? (cycle < 0.09 ? 1 : 0.55) : 0;
  return { strike, intensity, sinceStrike: cycle };
}
