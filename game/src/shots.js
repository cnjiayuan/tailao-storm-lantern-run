// Deterministic screenshot poses (?shot=1..4) for the night run. Each
// parks the real game state at a photogenic moment — a lantern gate over
// the granite, the lit cockpit inside a storm cell's edge, a low pass
// over Lantern Lake with the lighthouse sweeping, and the night runway
// approach — so the entry screenshots are genuine renders of this code.

import { makeGates } from './course.js';
import { makeLanterns, makeStormCells } from './missions.js';

function aimBehindGate(state, gate, back, above, side = 0) {
  const forwardX = Math.sin(gate.heading);
  const forwardZ = -Math.cos(gate.heading);
  const rightX = Math.cos(gate.heading);
  const rightZ = Math.sin(gate.heading);
  state.x = gate.x - forwardX * back + rightX * side;
  state.z = gate.z - forwardZ * back + rightZ * side;
  state.y = gate.y + above;
  state.heading = gate.heading;
}

function markPassed(state, count) {
  state.gates.forEach((gate, index) => {
    gate.passed = index < count;
  });
  state.activeGate = count;
  state.gatesPassed = count;
}

export function stageScreenshot(state, shot) {
  if (!state.staged) {
    state.staged = true;
    state.gates = makeGates();
    state.lanterns = makeLanterns();
    state.cells = makeStormCells();
    state.mode = 'flying';
    state.time = 82;
    state.score = 940;
    state.throttle = 0.78;
    state.speed = 84;
    state.fuel = 330;
    state.message = '';
    state.messageT = 0;
    state.landingLight = true;
  }

  if (shot === '1') {
    state.cockpit = false;
    markPassed(state, 1);
    aimBehindGate(state, state.gates[1], 430, 26, -60);
    state.roll = 0.38;
    state.pitch = 0.05;
    state.nextGateDist = 438;
    state.gateBearing = 0.1;
    state.lanternsTaken = 2;
  } else if (shot === '2') {
    state.cockpit = true;
    markPassed(state, 6);
    aimBehindGate(state, state.gates[6], 520, 10, 0);
    state.roll = -0.22;
    state.pitch = 0.02;
    state.nextGateDist = 524;
    state.gateBearing = 0.02;
    state.score = 1480;
    state.time = 104;
    state.lanternsTaken = 5;
    state.stormDepth = 0.55;
    state.lanternFlash = 1;
  } else if (shot === '3') {
    state.cockpit = false;
    markPassed(state, 7);
    aimBehindGate(state, state.gates[7], 560, 40, 90);
    state.heading += 0.24;
    state.roll = -0.46;
    state.pitch = -0.04;
    state.nextGateDist = 571;
    state.gateBearing = -0.2;
    state.score = 1760;
    state.time = 121;
    state.lanternsTaken = 7;
  } else {
    state.cockpit = false;
    markPassed(state, 14);
    state.x = 1010;
    state.z = 4300;
    state.y = 255;
    state.heading = 2.41;
    state.roll = 0.3;
    state.pitch = -0.06;
    state.nextGateDist = 690;
    state.gateBearing = 0.05;
    state.score = 2340;
    state.time = 158;
    state.lanternsTaken = 11;
    state.message = 'All gates clear — land on the lit headland runway!';
    state.messageT = 3;
  }
  state.vy = Math.sin(state.pitch) * state.speed;
  state.stall = false;
}
