// Fourteen lantern gates for the night run: a new line that starts over
// the high granite, threads the river valley, skims Lantern Lake, crosses
// the terraces in a slalom the dawn course never flew, and only then
// turns out over the dark coast for the headland runway.

import { groundHeight } from './terrain.js';
import { COURSE } from './config.js';

const GATE_PLAN = [
  [-1280, -1980, 230],
  [-560, -1240, 185],
  [60, -560, 165],
  [620, 60, 150],
  [1180, 640, 135],
  [860, 1300, 125],
  [240, 1860, 135],
  [-350, 2420, 120],
  [-980, 2920, 175],
  [-420, 3380, 150],
  [180, 3720, 130],
  [760, 3980, 120],
  [1240, 4280, 115],
  [1560, 4620, 110],
];

export function makeGates() {
  return GATE_PLAN.map((spot, index) => {
    const [x, z, clearance] = spot;
    const following = GATE_PLAN[index + 1] || [x + 260, z + 430];
    return {
      index,
      x,
      z,
      y: Math.max(groundHeight(x, z), 0) + clearance,
      heading: Math.atan2(following[0] - x, -(following[1] - z)),
      radius: COURSE.ringRadius,
      passed: false,
    };
  });
}

export const RUNWAY = {
  x: 1750,
  z: 5050,
  heading: 2.41,
  length: COURSE.runwayLength,
  width: COURSE.runwayWidth,
  y: 0,
};
RUNWAY.y = Math.max(groundHeight(RUNWAY.x, RUNWAY.z), 6) + 2;

export function gateCrossed(gate, before, after) {
  const normalX = Math.sin(gate.heading);
  const normalZ = -Math.cos(gate.heading);
  const sideBefore = (before.x - gate.x) * normalX + (before.z - gate.z) * normalZ;
  const sideAfter = (after.x - gate.x) * normalX + (after.z - gate.z) * normalZ;
  if (sideBefore === sideAfter) return false;
  if ((sideBefore < 0) === (sideAfter < 0)) return false;
  const fraction = sideBefore / (sideBefore - sideAfter);
  const crossX = before.x + (after.x - before.x) * fraction;
  const crossY = before.y + (after.y - before.y) * fraction;
  const crossZ = before.z + (after.z - before.z) * fraction;
  const miss = Math.hypot(crossX - gate.x, crossY - gate.y, crossZ - gate.z);
  return miss <= gate.radius;
}

export function runwayFrame() {
  const alongX = Math.sin(RUNWAY.heading);
  const alongZ = -Math.cos(RUNWAY.heading);
  return {
    alongX,
    alongZ,
    acrossX: -alongZ,
    acrossZ: alongX,
  };
}

export function runwayLocal(pos) {
  const frame = runwayFrame();
  const dx = pos.x - RUNWAY.x;
  const dz = pos.z - RUNWAY.z;
  return {
    along: dx * frame.alongX + dz * frame.alongZ,
    across: dx * frame.acrossX + dz * frame.acrossZ,
    above: pos.y - RUNWAY.y,
  };
}
