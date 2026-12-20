// Tailao Storm Lantern Run — the night sortie itself: flight model,
// lantern-gate scoring, lantern pickups, storm-cell bonuses, fuel,
// landing judgement and the title / pause / crash / finish screens.
// Fourteen lantern gates over moonlit granite and tea terraces, then
// put her down on the lit headland runway before the storm arrives.

import { GAME_TITLE, GAME_SUBTITLE, PLANE, COURSE, NIGHT, PALETTE, clamp, wrapAngle } from './config.js';
import { groundHeight } from './terrain.js';
import { makeGates, gateCrossed, runwayLocal, RUNWAY } from './course.js';
import { makeLanterns, makeStormCells, lanternNear, stormAt, lightningAt } from './missions.js';
import { ViewCamera, paintSky, paintTerrain, paintRings, paintLanterns, paintStormCells, paintRain, paintMist } from './render.js';
import { paintAircraft } from './aircraft.js';
import { paintHud, paintCockpit, clockText } from './hud.js';
import { PilotInput } from './input.js';
import { NightAudio } from './audio.js';
import { stageScreenshot } from './shots.js';
import { windDrift, turbulenceShake } from './weather.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const camera = new ViewCamera(innerWidth, innerHeight);
const audio = new NightAudio();

function fitCanvas() {
  const density = Math.min(2, devicePixelRatio || 1);
  canvas.width = Math.round(innerWidth * density);
  canvas.height = Math.round(innerHeight * density);
  canvas.style.width = `${innerWidth}px`;
  canvas.style.height = `${innerHeight}px`;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  camera.resize(innerWidth, innerHeight);
}
addEventListener('resize', fitCanvas);
fitCanvas();

export const state = {
  mode: 'title',
  x: PLANE.startPos.x,
  y: PLANE.startPos.y,
  z: PLANE.startPos.z,
  heading: PLANE.startHeading,
  pitch: 0,
  roll: 0,
  speed: PLANE.startSpeed,
  throttle: 0.62,
  vy: 0,
  fuel: PLANE.fuelSeconds,
  camX: 0,
  camY: 0,
  camZ: 0,
  time: 0,
  score: 0,
  gates: makeGates(),
  gatesTotal: COURSE.ringCount,
  gatesPassed: 0,
  activeGate: 0,
  lanterns: makeLanterns(),
  lanternsTotal: NIGHT.lanternCount,
  lanternsTaken: 0,
  lanternStreak: 0,
  lanternFlash: 0,
  cells: makeStormCells(),
  stormDepth: 0,
  stormTime: 0,
  nextGateDist: null,
  gateBearing: null,
  stall: false,
  agl: 999,
  message: '',
  messageT: 0,
  cockpit: false,
  landingLight: false,
  shake: 0,
  staged: false,
  best: Number(localStorage.getItem('tailao-night-best') || 0),
};

function startSortie() {
  Object.assign(state, {
    mode: 'flying',
    x: PLANE.startPos.x,
    y: PLANE.startPos.y,
    z: PLANE.startPos.z,
    heading: PLANE.startHeading,
    pitch: 0,
    roll: 0,
    speed: PLANE.startSpeed,
    throttle: 0.62,
    vy: 0,
    fuel: PLANE.fuelSeconds,
    time: 0,
    score: 0,
    gates: makeGates(),
    gatesPassed: 0,
    activeGate: 0,
    lanterns: makeLanterns(),
    lanternsTaken: 0,
    lanternStreak: 0,
    lanternFlash: 0,
    cells: makeStormCells(),
    stormDepth: 0,
    stormTime: 0,
    landingLight: false,
    message: 'Gate 1 — follow the lantern ring',
    messageT: 3,
  });
}

const pilot = new PilotInput(canvas, (code) => {
  if (code === 'Enter' || code === 'MouseDown') {
    audio.ensureStarted();
    if (state.mode === 'title' || state.mode === 'crashed' || state.mode === 'finished') {
      startSortie();
    }
  }
  if (code === 'KeyP' || code === 'Escape') {
    if (state.mode === 'flying') state.mode = 'paused';
    else if (state.mode === 'paused') state.mode = 'flying';
  }
  if (code === 'KeyC') state.cockpit = !state.cockpit;
  if (code === 'KeyL') state.landingLight = !state.landingLight;
  if (code === 'KeyM') audio.toggleMute();
  if (code === 'KeyT' && state.mode !== 'title') startSortie();
});

function updateGateTracking(before) {
  const gate = state.gates[state.activeGate];
  if (!gate) {
    state.nextGateDist = Math.hypot(RUNWAY.x - state.x, RUNWAY.y - state.y, RUNWAY.z - state.z);
    state.gateBearing = null;
    return;
  }
  state.nextGateDist = Math.hypot(gate.x - state.x, gate.y - state.y, gate.z - state.z);
  const bearing = Math.atan2(gate.x - state.x, -(gate.z - state.z));
  state.gateBearing = wrapAngle(bearing - state.heading);
  if (!gateCrossed(gate, before, state)) return;

  gate.passed = true;
  state.gatesPassed += 1;
  state.activeGate += 1;
  const centreBonus = Math.max(0, 60 - Math.round(state.nextGateDist / 12));
  state.score += 100 + centreBonus;
  const allClear = state.activeGate >= state.gates.length;
  audio.gateChime(allClear);
  state.message = allClear
    ? 'All gates clear — land on the lit headland runway!'
    : `Gate ${state.gatesPassed} clear  +${100 + centreBonus}`;
  state.messageT = 2.6;
}

function updateLanterns() {
  for (const lantern of state.lanterns) {
    if (!lanternNear(lantern, state)) continue;
    lantern.taken = true;
    state.lanternsTaken += 1;
    state.lanternStreak += 1;
    state.lanternFlash = 1.2;
    state.score += NIGHT.lanternScore;
    audio.lanternChime(state.lanternStreak);
    state.message = `Lantern lit  +${NIGHT.lanternScore}  (${state.lanternsTaken}/${state.lanternsTotal})`;
    state.messageT = 1.6;
  }
}

// A storm cell pays once, when the aircraft leaves it after crossing
// its core above stall speed — ducking around the edge earns nothing.
function updateStorm() {
  const storm = stormAt(state.cells, state, state.time);
  const depth = storm ? storm.depth : 0;
  state.stormDepth = depth;
  if (storm && depth > 0.45) state.stormTime += 1 / 60;
  if (storm && !storm.cell.inside) {
    storm.cell.inside = true;
    storm.cell.enteredFast = state.speed > PLANE.stallSpeed + 12;
  }
  if (!storm) {
    for (const cell of state.cells) {
      if (cell.inside && !cell.threaded && cell.enteredFast) {
        cell.threaded = true;
        state.score += NIGHT.stormScore;
        state.message = `Storm threaded  +${NIGHT.stormScore}`;
        state.messageT = 2.2;
        audio.gateChime(false);
      }
      cell.inside = false;
    }
  }
}

function checkLanding() {
  if (state.activeGate < state.gates.length) return false;
  const local = runwayLocal(state);
  const onStrip = Math.abs(local.along) < RUNWAY.length / 2
    && Math.abs(local.across) < RUNWAY.width / 2;
  if (!onStrip || local.above > 7) return false;
  if (state.vy <= -COURSE.touchdownSinkMax - 2.5) return false;
  finishSortie();
  return true;
}

function finishSortie() {
  state.mode = 'finished';
  const timeBonus = Math.max(0, Math.round((COURSE.parTime - state.time) * 4));
  const fuelBonus = Math.max(0, Math.round(state.fuel * 0.5));
  state.score += 250 + timeBonus + fuelBonus;
  if (state.score > state.best) {
    state.best = state.score;
    localStorage.setItem('tailao-night-best', String(state.best));
  }
  audio.gateChime(true);
}

function flyStep(dt) {
  const controls = pilot.readControls();
  state.throttle = clamp(state.throttle + controls.throttleRate * dt * 0.55, 0, 1);
  const targetRoll = controls.roll * PLANE.maxBank;
  state.roll += (targetRoll - state.roll) * Math.min(1, dt * 3.2);
  state.pitch = clamp(state.pitch + controls.pitch * dt * 0.85, -0.62, 0.62);
  if (controls.pitch === 0) state.pitch *= Math.pow(0.35, dt);

  const bankTurn = (Math.tan(state.roll) * 9.81) / Math.max(28, state.speed);
  state.heading += (bankTurn + controls.yaw * 0.22) * dt;

  state.fuel = Math.max(0, state.fuel - dt * (0.35 + state.throttle * 0.9));
  const engineThrust = state.fuel > 0 ? state.throttle * 46 + (controls.boost ? 16 : 0) : 0;
  const drag = 0.0038 * state.speed * state.speed + Math.max(0, state.pitch) * 14;
  state.speed = clamp(state.speed + (engineThrust - drag) * dt, 12, PLANE.maxSpeed + 22);
  state.stall = state.speed < PLANE.stallSpeed;
  if (state.stall) state.pitch = clamp(state.pitch - dt * 0.5, -0.62, 0.62);
  if (state.fuel === 0 && state.messageT <= 0) {
    state.message = 'Fuel dry — glide her home on the lights';
    state.messageT = 3;
  } else if (state.fuel < 45 && state.fuel > 44 && state.messageT <= 0) {
    state.message = 'Low fuel — ease the throttle';
    state.messageT = 2.6;
  }

  const before = { x: state.x, y: state.y, z: state.z };
  const horizontal = Math.cos(state.pitch) * state.speed;
  state.vy = Math.sin(state.pitch) * state.speed - (state.stall ? 13 : 0);
  state.x += Math.sin(state.heading) * horizontal * dt;
  state.z += -Math.cos(state.heading) * horizontal * dt;
  state.y += state.vy * dt;
  const drift = windDrift(state, state.time, dt, state.cells);
  state.x += drift.dx;
  state.z += drift.dz;
  state.y += drift.dy;
  state.roll += turbulenceShake(state, state.time, state.cells);
  state.time += dt;
  state.messageT = Math.max(0, state.messageT - dt);
  state.lanternFlash = Math.max(0, state.lanternFlash - dt);

  updateGateTracking(before);
  updateLanterns();
  updateStorm();
  if (lightningAt(state.time).strike && Math.random() < 0.02) audio.thunder();
  if (checkLanding()) return;

  const ground = Math.max(groundHeight(state.x, state.z), 0);
  state.agl = state.y - ground;
  if (state.y <= ground + 3) {
    state.mode = 'crashed';
    state.shake = 1;
    audio.touchdownThud();
  }
  audio.followFlight(state.throttle, state.speed, true, state.stormDepth);
}

function chaseCamera(dt) {
  const back = state.cockpit ? 0 : 72;
  const lift = state.cockpit ? 2.2 : 8;
  const targetX = state.x - Math.sin(state.heading) * back;
  const targetZ = state.z + Math.cos(state.heading) * back;
  const targetY = state.y + lift;
  const blend = state.mode === 'title' ? 1 : Math.min(1, dt * 5.5);
  state.camX += (targetX - state.camX) * blend;
  state.camY += (targetY - state.camY) * blend;
  state.camZ += (targetZ - state.camZ) * blend;
  const floor = Math.max(groundHeight(state.camX, state.camZ), 0) + 6;
  if (state.camY < floor) state.camY = floor;
}

function paintFrame(now) {
  const width = innerWidth;
  const height = innerHeight;
  ctx.save();
  if (state.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 14 * state.shake, (Math.random() - 0.5) * 14 * state.shake);
    state.shake = Math.max(0, state.shake - 0.02);
  }
  paintSky(ctx, camera, state, now);
  paintTerrain(ctx, camera, state, now);
  paintStormCells(ctx, camera, state, state.cells, now);
  paintMist(ctx, camera, state, now);
  paintLanterns(ctx, camera, state, state.lanterns, now);
  paintRings(ctx, camera, state, state.gates, state.activeGate, now);
  if (state.cockpit) {
    paintCockpit(ctx, width, height, state, pilot.readControls());
  } else {
    const scale = (Math.min(width, height) / 780) * 0.82;
    paintAircraft(ctx, width / 2, height * 0.63, scale, state.roll, state.pitch, now, state.throttle, state.landingLight);
  }
  ctx.restore();
  paintRain(ctx, camera, state, now, state.stormDepth);

  if (state.mode === 'flying' || state.mode === 'paused') {
    paintHud(ctx, width, height, state);
  }
  if (state.mode === 'title') paintTitle(width, height, now);
  if (state.mode === 'paused') {
    screenOverlay(width, height, 'PAUSED', 'P to resume · C camera · L landing light · M mute · T restart');
  }
  if (state.mode === 'crashed') {
    screenOverlay(
      width, height, 'DOWN IN THE DARK',
      `Gates ${state.gatesPassed}/${state.gatesTotal} · Lanterns ${state.lanternsTaken}/${state.lanternsTotal} · Score ${state.score} · Time ${clockText(state.time)} — Enter to fly again`,
    );
  }
  if (state.mode === 'finished') {
    const medal = state.time <= COURSE.parTime
      ? '🌕 Moon gold'
      : state.time <= COURSE.parTime * 1.4 ? '🌔 Moon silver' : '🌒 Moon bronze';
    screenOverlay(
      width, height, 'LANDED BEFORE THE STORM',
      `${medal} · Lanterns ${state.lanternsTaken}/${state.lanternsTotal} · Time ${clockText(state.time)} · Score ${state.score} · Best ${state.best} — Enter to fly again`,
    );
  }
  paintVignette(width, height);
}

function paintVignette(width, height) {
  const shade = ctx.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.42,
    width / 2, height / 2, Math.max(width, height) * 0.78,
  );
  shade.addColorStop(0, 'rgba(2,6,16,0)');
  shade.addColorStop(1, 'rgba(2,6,16,0.42)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
}

function screenOverlay(width, height, title, subtitle) {
  ctx.fillStyle = 'rgba(4,10,22,0.5)';
  ctx.fillRect(0, 0, width, height);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 52px Georgia, serif';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 16;
  ctx.fillText(title, width / 2, height * 0.42);
  ctx.shadowBlur = 0;
  ctx.font = '600 19px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(226,238,255,0.92)';
  ctx.fillText(subtitle, width / 2, height * 0.42 + 44);
}

function paintTitle(width, height, now) {
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,10,0.7)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = '#eef4ff';
  ctx.font = `800 ${Math.round(Math.min(76, width * 0.068))}px Georgia, serif`;
  ctx.fillText(GAME_TITLE, width / 2, height * 0.2);
  ctx.shadowBlur = 8;
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(226,238,255,0.95)';
  ctx.fillText(GAME_SUBTITLE, width / 2, height * 0.2 + 40);
  ctx.shadowBlur = 0;

  const boxWidth = Math.min(700, width * 0.88);
  const boxX = width / 2 - boxWidth / 2;
  const boxY = height * 0.68;
  ctx.fillStyle = 'rgba(5,14,28,0.7)';
  ctx.strokeStyle = 'rgba(170,200,255,0.4)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxWidth, 182, 16);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '700 19px system-ui, sans-serif';
  ctx.fillText('Thread 14 lantern gates, light the floating lanterns, dodge — or thread — the storm', width / 2, boxY + 38);
  ctx.font = '500 16.5px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(226,238,255,0.88)';
  ctx.fillText('W/S pitch · A/D bank · Q/E rudder · Shift/Ctrl throttle · F chop · Space boost', width / 2, boxY + 72);
  ctx.fillText('Mouse steers too · C cockpit view · L landing light · P pause · M mute', width / 2, boxY + 100);
  const pulse = 0.72 + Math.sin(now * 3.2) * 0.28;
  ctx.fillStyle = `rgba(255,182,61,${pulse})`;
  ctx.font = '800 23px system-ui, sans-serif';
  ctx.fillText(state.best ? `▶  ENTER TO FLY THE NIGHT   ·   BEST ${state.best}` : '▶  ENTER TO FLY THE NIGHT', width / 2, boxY + 146);
}

function attractFlight(now) {
  const orbit = now * 0.045;
  state.x = -500 + Math.cos(orbit) * 1500;
  state.z = 300 + Math.sin(orbit) * 1500;
  state.y = 660 + Math.sin(now * 0.24) * 60;
  state.heading = Math.atan2(-Math.sin(orbit), -Math.cos(orbit)) + Math.PI;
  state.roll = 0.34;
  state.pitch = 0.03;
  state.speed = 64;
  state.landingLight = true;
  chaseCamera(1);
}

const shotParam = new URLSearchParams(location.search).get('shot');
let lastFrame = performance.now();

function frame(nowMs) {
  const now = nowMs / 1000;
  const dt = Math.min(0.05, (nowMs - lastFrame) / 1000);
  lastFrame = nowMs;
  if (shotParam) {
    stageScreenshot(state, shotParam);
    chaseCamera(1);
  } else if (state.mode === 'title') {
    attractFlight(now);
  } else if (state.mode === 'flying') {
    flyStep(dt);
    chaseCamera(dt);
  } else {
    chaseCamera(dt);
    audio.followFlight(state.throttle, state.speed, false, 0);
  }
  paintFrame(now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
