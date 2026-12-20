// Pseudo-3D night renderer on Canvas 2D: a star field and a high moon,
// a painter-sorted heightfield mesh in moonlight, moon glitter on the
// sea and on Lantern Lake, glowing lantern rings, drifting rain shafts
// for the storm cells, the lighthouse sweep, and valley mist.

import { WORLD } from './config.js';
import { groundHeight, groundColour, coastLineX, LIGHTHOUSE, LAKE } from './terrain.js';
import { RUNWAY } from './course.js';
import { cellCentre, lightningAt } from './missions.js';

export class ViewCamera {
  constructor(width, height) {
    this.resize(width, height);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.focal = height * 1.05;
  }

  project(state, x, y, z) {
    const dx = x - state.camX;
    const dy = y - state.camY;
    const dz = z - state.camZ;
    const sinH = Math.sin(state.heading);
    const cosH = Math.cos(state.heading);
    const forward = dx * sinH - dz * cosH;
    const right = dx * cosH + dz * sinH;
    const sinP = Math.sin(state.pitch * 0.55);
    const cosP = Math.cos(state.pitch * 0.55);
    const up = dy * cosP - forward * sinP;
    const depth = forward * cosP + dy * sinP;
    if (depth < 8) return null;
    let screenX = this.width / 2 + (right / depth) * this.focal;
    let screenY = this.height * 0.52 - (up / depth) * this.focal;
    const rollAngle = -state.roll * 0.55;
    const offsetX = screenX - this.width / 2;
    const offsetY = screenY - this.height * 0.52;
    const cosR = Math.cos(rollAngle);
    const sinR = Math.sin(rollAngle);
    screenX = this.width / 2 + offsetX * cosR - offsetY * sinR;
    screenY = this.height * 0.52 + offsetX * sinR + offsetY * cosR;
    return { x: screenX, y: screenY, depth };
  }
}

const FOG_RGB = [16, 28, 52];

function applyFog(rgb, depth) {
  const t = Math.min(1, Math.max(0, (depth - 1300) / (WORLD.viewDistance - 1300)));
  const k = t * t * 0.94;
  const r = Math.round(rgb[0] + (FOG_RGB[0] - rgb[0]) * k);
  const g = Math.round(rgb[1] + (FOG_RGB[1] - rgb[1]) * k);
  const b = Math.round(rgb[2] + (FOG_RGB[2] - rgb[2]) * k);
  return `rgb(${r},${g},${b})`;
}

// A fixed star field on a celestial dome around the camera: generated
// once from a golden-angle spiral so it never twinkles into new shapes.
const STARS = [];
for (let i = 0; i < 260; i += 1) {
  const angle = i * 2.39996;
  const radius = 2600 + ((i * 613) % 5400);
  STARS.push({
    x: Math.cos(angle) * radius,
    z: Math.sin(angle) * radius - 800,
    y: 900 + ((i * 389) % 2400),
    size: 0.7 + ((i * 37) % 10) / 6,
    phase: i * 0.77,
  });
}

export function paintSky(ctx, camera, state, time) {
  const { width, height } = camera;
  const gradient = ctx.createLinearGradient(0, 0, 0, height);
  gradient.addColorStop(0, '#040814');
  gradient.addColorStop(0.36, '#0a1834');
  gradient.addColorStop(0.58, '#17335c');
  gradient.addColorStop(0.74, '#2c4a74');
  gradient.addColorStop(1, '#3d5a80');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  for (const star of STARS) {
    const point = camera.project(state, state.camX + star.x, star.y, state.camZ + star.z);
    if (!point || point.y > height * 0.72) continue;
    const twinkle = 0.55 + 0.45 * Math.sin(time * 1.7 + star.phase);
    ctx.fillStyle = `rgba(220,232,255,${0.75 * twinkle})`;
    ctx.fillRect(point.x, point.y, star.size, star.size);
  }

  const moonPoint = camera.project(
    state,
    state.camX + Math.sin(WORLD.moonAzimuth) * 9000,
    state.camY + Math.tan(WORLD.moonElevation) * 9000,
    state.camZ - Math.cos(WORLD.moonAzimuth) * 9000,
  );
  if (moonPoint) {
    const halo = ctx.createRadialGradient(moonPoint.x, moonPoint.y, 0, moonPoint.x, moonPoint.y, height * 0.6);
    halo.addColorStop(0, 'rgba(214,228,255,0.5)');
    halo.addColorStop(0.1, 'rgba(170,195,240,0.2)');
    halo.addColorStop(1, 'rgba(170,195,240,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#f4f7ff';
    ctx.beginPath();
    ctx.arc(moonPoint.x, moonPoint.y, height * 0.038, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(178,196,228,0.5)';
    for (const [ox, oy, r] of [[-0.012, 0.008, 0.011], [0.014, -0.006, 0.008], [0.004, 0.016, 0.006]]) {
      ctx.beginPath();
      ctx.arc(moonPoint.x + height * ox, moonPoint.y + height * oy, height * r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const flash = lightningAt(time);
  if (flash.intensity > 0) {
    ctx.fillStyle = `rgba(190,210,255,${flash.intensity * 0.22})`;
    ctx.fillRect(0, 0, width, height);
  }
  paintClouds(ctx, camera, state, time);
}

const CLOUD_FIELD = [];
for (let i = 0; i < 70; i += 1) {
  const angle = i * 2.39996;
  const radius = 700 + ((i * 173) % 4600);
  CLOUD_FIELD.push({
    x: Math.cos(angle) * radius + ((i * 911) % 2400) - 1200,
    z: Math.sin(angle) * radius + ((i * 733) % 5200) - 1600,
    y: 620 + ((i * 389) % 620),
    size: 300 + ((i * 271) % 520),
    drift: 3 + (i % 5),
  });
}

function paintClouds(ctx, camera, state, time) {
  const visible = CLOUD_FIELD
    .map((cloud) => ({ cloud, point: camera.project(state, cloud.x + time * cloud.drift, cloud.y, cloud.z) }))
    .filter((entry) => entry.point && entry.point.depth > 200)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { cloud, point } of visible) {
    const scale = (cloud.size / point.depth) * camera.focal * 0.01;
    if (scale < 0.06) continue;
    const puffWidth = 340 * scale;
    const puffHeight = 74 * scale;
    const alpha = Math.min(0.42, 220 / point.depth);
    for (let k = 0; k < 5; k += 1) {
      const offsetX = (k - 2) * puffWidth * 0.22;
      const offsetY = Math.sin(k * 2.1 + cloud.x) * puffHeight * 0.22;
      const glow = ctx.createRadialGradient(
        point.x + offsetX, point.y + offsetY, 0,
        point.x + offsetX, point.y + offsetY, puffWidth * 0.34,
      );
      glow.addColorStop(0, `rgba(148,172,214,${alpha})`);
      glow.addColorStop(0.7, `rgba(96,120,168,${alpha * 0.55})`);
      glow.addColorStop(1, 'rgba(96,120,168,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(point.x + offsetX, point.y + offsetY, puffWidth * 0.34, puffHeight * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function seaColour(x, z, time) {
  const sparkle = Math.sin(x * 0.012 + z * 0.005 + time * 0.4) * Math.sin(z * 0.009 - x * 0.003);
  const lane = Math.max(0, 1 - Math.abs(((x * 0.83 + z * 0.55) % 2600) - 1300) / 1300);
  const base = [18, 42, 66];
  const silver = [186, 205, 235];
  const k = Math.min(1, lane * 0.55 + Math.max(0, sparkle - 0.6) * 0.8);
  return [
    base[0] + (silver[0] - base[0]) * k,
    base[1] + (silver[1] - base[1]) * k,
    base[2] + (silver[2] - base[2]) * k,
  ];
}

export function paintTerrain(ctx, camera, state, time) {
  const step = 62;
  const half = 38;
  const sinH = Math.sin(state.heading);
  const cosH = Math.cos(state.heading);
  const rows = [];
  for (let j = 0; j <= half * 2; j += 1) {
    const row = [];
    const forwardDist = (j - 6) * step * 1.35;
    for (let i = 0; i <= half * 2; i += 1) {
      const side = (i - half) * step * (1 + Math.max(0, forwardDist) / 2600);
      const worldX = state.camX + sinH * forwardDist + cosH * side;
      const worldZ = state.camZ - cosH * forwardDist + sinH * side;
      const worldY = Math.max(groundHeight(worldX, worldZ), 0);
      row.push({ worldX, worldY, worldZ, point: camera.project(state, worldX, worldY, worldZ) });
    }
    rows.push(row);
  }
  for (let j = half * 2 - 1; j >= 0; j -= 1) {
    for (let i = 0; i < half * 2; i += 1) {
      const a = rows[j][i];
      const b = rows[j][i + 1];
      const c = rows[j + 1][i + 1];
      const d = rows[j + 1][i];
      if (!a.point || !b.point || !c.point || !d.point) continue;
      const centreX = (a.worldX + c.worldX) / 2;
      const centreZ = (a.worldZ + c.worldZ) / 2;
      const centreH = (a.worldY + b.worldY + c.worldY + d.worldY) / 4;
      const depth = (a.point.depth + c.point.depth) / 2;
      const overSea = centreH <= 1.5 && centreX > coastLineX(centreZ) - 300;
      const overLake = Math.hypot(centreX - LAKE.x, centreZ - LAKE.z) < LAKE.radius * 0.82
        && Math.abs(centreH - LAKE.level) < 4;
      const rgb = overSea || overLake
        ? seaColour(centreX, centreZ, time)
        : groundColour(centreX, centreZ, centreH);
      ctx.fillStyle = applyFog(rgb, depth);
      ctx.beginPath();
      ctx.moveTo(a.point.x, a.point.y);
      ctx.lineTo(b.point.x, b.point.y);
      ctx.lineTo(c.point.x, c.point.y);
      ctx.lineTo(d.point.x, d.point.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  paintRunway(ctx, camera, state);
  paintLighthouse(ctx, camera, state, time);
}

function paintRunway(ctx, camera, state) {
  const { x, z, y, heading, length, width } = RUNWAY;
  const forwardX = Math.sin(heading);
  const forwardZ = -Math.cos(heading);
  const rightX = Math.cos(heading);
  const rightZ = Math.sin(heading);
  const corner = (along, side) => camera.project(
    state,
    x + forwardX * along + rightX * side,
    y,
    z + forwardZ * along + rightZ * side,
  );
  const c1 = corner(-length / 2, -width / 2);
  const c2 = corner(-length / 2, width / 2);
  const c3 = corner(length / 2, width / 2);
  const c4 = corner(length / 2, -width / 2);
  if (!c1 || !c2 || !c3 || !c4) return;
  ctx.fillStyle = applyFog([30, 36, 44], c1.depth);
  ctx.beginPath();
  ctx.moveTo(c1.x, c1.y);
  ctx.lineTo(c2.x, c2.y);
  ctx.lineTo(c3.x, c3.y);
  ctx.lineTo(c4.x, c4.y);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(220,232,255,0.9)';
  for (let i = -3; i <= 3; i += 1) {
    const a = corner(-length / 2 + 14, (i * width) / 8 - 2.4);
    const b = corner(-length / 2 + 62, (i * width) / 8 + 2.4);
    if (a && b) {
      ctx.fillRect(
        Math.min(a.x, b.x), Math.min(a.y, b.y),
        Math.max(2, Math.abs(b.x - a.x)), Math.max(2, Math.abs(b.y - a.y)),
      );
    }
  }
  for (let d = -length / 2 + 110; d < length / 2 - 40; d += 92) {
    const a = corner(d, -2);
    const b = corner(d + 44, 2);
    if (a && b) {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(a.x, b.y);
      ctx.closePath();
      ctx.fill();
    }
  }
  // At night the edge lights carry the approach: brighter halos, and a
  // green threshold bar a pilot can pick out from the last gate.
  for (let d = -length / 2; d <= length / 2; d += 65) {
    for (const side of [-1, 1]) {
      const point = corner(d, side * (width / 2 + 5));
      if (!point) continue;
      const radius = Math.max(2, 1100 / point.depth);
      const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius * 4.5);
      glow.addColorStop(0, 'rgba(150,200,255,0.95)');
      glow.addColorStop(1, 'rgba(150,200,255,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(point.x, point.y, radius * 4.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function paintLighthouse(ctx, camera, state, time) {
  const base = camera.project(state, LIGHTHOUSE.x, LIGHTHOUSE.y - 46, LIGHTHOUSE.z);
  const top = camera.project(state, LIGHTHOUSE.x, LIGHTHOUSE.y, LIGHTHOUSE.z);
  if (!base || !top) return;
  const towerWidth = Math.max(2, 2600 / base.depth);
  ctx.strokeStyle = 'rgba(210,220,235,0.9)';
  ctx.lineWidth = towerWidth;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y);
  ctx.lineTo(top.x, top.y);
  ctx.stroke();
  // The beam sweeps a full circle every nine seconds; when it points at
  // the camera it flares, otherwise it rakes a cone across the water.
  const sweep = (time * Math.PI * 2) / 9;
  const beamDirX = Math.sin(sweep);
  const beamDirZ = -Math.cos(sweep);
  const reach = 1500;
  const tip = camera.project(
    state,
    LIGHTHOUSE.x + beamDirX * reach,
    LIGHTHOUSE.y - 60,
    LIGHTHOUSE.z + beamDirZ * reach,
  );
  if (tip) {
    const beam = ctx.createLinearGradient(top.x, top.y, tip.x, tip.y);
    beam.addColorStop(0, 'rgba(255,244,200,0.4)');
    beam.addColorStop(1, 'rgba(255,244,200,0)');
    ctx.strokeStyle = beam;
    ctx.lineWidth = Math.max(3, 5200 / top.depth);
    ctx.beginPath();
    ctx.moveTo(top.x, top.y);
    ctx.lineTo(tip.x, tip.y);
    ctx.stroke();
  }
  const lampGlow = ctx.createRadialGradient(top.x, top.y, 0, top.x, top.y, towerWidth * 5);
  lampGlow.addColorStop(0, 'rgba(255,244,200,0.95)');
  lampGlow.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(top.x, top.y, towerWidth * 5, 0, Math.PI * 2);
  ctx.fill();
}

export function paintRings(ctx, camera, state, gates, activeIndex, time) {
  const visible = gates
    .map((gate) => ({ gate, point: camera.project(state, gate.x, gate.y, gate.z) }))
    .filter((entry) => entry.point && !entry.gate.passed)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { gate, point } of visible) {
    const isActive = gate.index === activeIndex;
    const radius = (gate.radius / point.depth) * camera.focal;
    if (radius < 3) continue;
    const facing = Math.abs(Math.cos(state.heading - gate.heading));
    const radiusX = Math.max(radius * 0.18, radius * facing);
    const pulse = isActive ? 1 + Math.sin(time * 4.2) * 0.05 : 1;
    const colour = isActive ? '255,180,84' : '255,157,69';

    ctx.strokeStyle = `rgba(${colour},${isActive ? 0.4 : 0.2})`;
    ctx.lineWidth = Math.max(3, radius * 0.17);
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, radiusX * pulse, radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `rgba(${colour},0.98)`;
    ctx.lineWidth = Math.max(2, radius * 0.055);
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, radiusX * pulse, radius * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Each gate is a ring of hanging lanterns: twelve warm points that
    // sway gently, brighter on the active gate.
    for (let k = 0; k < 12; k += 1) {
      const angle = (k / 12) * Math.PI * 2 + Math.sin(time * 1.3 + gate.index + k) * 0.03;
      const lx = point.x + Math.cos(angle) * radiusX * pulse;
      const ly = point.y + Math.sin(angle) * radius * pulse;
      const glowR = Math.max(2, radius * (isActive ? 0.075 : 0.05));
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, glowR * 3);
      glow.addColorStop(0, `rgba(255,196,110,${isActive ? 0.95 : 0.6})`);
      glow.addColorStop(1, 'rgba(255,157,69,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(lx, ly, glowR * 3, 0, Math.PI * 2);
      ctx.fill();
    }

    if (isActive) {
      const pillarTop = camera.project(state, gate.x, gate.y + 620, gate.z);
      if (pillarTop) {
        const beam = ctx.createLinearGradient(point.x, point.y, pillarTop.x, pillarTop.y);
        beam.addColorStop(0, 'rgba(255,180,84,0.32)');
        beam.addColorStop(1, 'rgba(255,180,84,0)');
        ctx.strokeStyle = beam;
        ctx.lineWidth = Math.max(2, radius * 0.1);
        ctx.beginPath();
        ctx.moveTo(point.x, point.y);
        ctx.lineTo(pillarTop.x, pillarTop.y);
        ctx.stroke();
      }
    }
  }
}

// Collectable lanterns: a warm paper globe with a hanging tail, bobbing
// on its string. Taken lanterns are simply not painted.
export function paintLanterns(ctx, camera, state, lanterns, time) {
  const visible = lanterns
    .map((lantern) => ({
      lantern,
      point: camera.project(
        state,
        lantern.x + Math.sin(time * 0.9 + lantern.sway) * 6,
        lantern.y + Math.sin(time * 1.4 + lantern.sway) * 4,
        lantern.z,
      ),
    }))
    .filter((entry) => entry.point && !entry.lantern.taken)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { lantern, point } of visible) {
    const size = Math.max(2.5, (26 / point.depth) * camera.focal * 0.09);
    const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, size * 4);
    glow.addColorStop(0, 'rgba(255,178,92,0.9)');
    glow.addColorStop(0.4, 'rgba(255,140,60,0.35)');
    glow.addColorStop(1, 'rgba(255,140,60,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(point.x, point.y, size * 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd9a0';
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, size * 0.72, size, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,217,160,0.7)';
    ctx.lineWidth = Math.max(1, size * 0.12);
    ctx.beginPath();
    ctx.moveTo(point.x, point.y + size);
    ctx.lineTo(point.x, point.y + size * 2.1);
    ctx.stroke();
    void lantern;
  }
}

// Storm cells as translucent rain shafts: a stacked set of soft discs
// from cloud base to the ground, drawn back to front.
export function paintStormCells(ctx, camera, state, cells, time) {
  const shafts = cells
    .map((cell) => {
      const centre = cellCentre(cell, time);
      return { cell, centre, point: camera.project(state, centre.x, 300, centre.z) };
    })
    .filter((entry) => entry.point)
    .sort((a, b) => b.point.depth - a.point.depth);
  for (const { cell, centre, point } of shafts) {
    const widthOnScreen = (cell.radius / point.depth) * camera.focal;
    if (widthOnScreen < 8) continue;
    for (let layer = 0; layer < 5; layer += 1) {
      const layerY = 60 + layer * 130;
      const p = camera.project(state, centre.x, layerY, centre.z);
      if (!p) continue;
      const w = (cell.radius * (1 - layer * 0.07) / p.depth) * camera.focal;
      const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, w);
      glow.addColorStop(0, 'rgba(140,175,230,0.13)');
      glow.addColorStop(1, 'rgba(140,175,230,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, w, w * 0.34, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Rain streaks in the camera's near field, denser inside a storm cell.
export function paintRain(ctx, camera, state, time, stormDepth) {
  const density = stormDepth > 0 ? 130 : 36;
  ctx.strokeStyle = `rgba(180,205,240,${stormDepth > 0 ? 0.5 : 0.28})`;
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  for (let i = 0; i < density; i += 1) {
    const seed = i * 977 + Math.floor(time * 22) * 131;
    const x = ((seed * 37) % 1000) / 1000 * camera.width;
    const y = ((seed * 91) % 1000) / 1000 * camera.height;
    const len = 12 + (seed % 17);
    ctx.moveTo(x, y);
    ctx.lineTo(x - len * 0.24, y + len);
  }
  ctx.stroke();
  void state;
}

export function paintMist(ctx, camera, state, time) {
  for (let i = 0; i < 14; i += 1) {
    const worldX = -1800 + ((i * 977) % 4200) + Math.sin(time * 0.05 + i) * 60;
    const worldZ = -2200 + ((i * 1319) % 7200);
    const worldY = 130 + ((i * 173) % 240);
    const point = camera.project(state, worldX, worldY, worldZ);
    if (!point || point.depth < 300) continue;
    const sheetWidth = (1500 / point.depth) * camera.focal * 0.5;
    const alpha = Math.min(0.26, 340 / point.depth);
    const glow = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, sheetWidth);
    glow.addColorStop(0, `rgba(170,200,240,${alpha})`);
    glow.addColorStop(1, 'rgba(170,200,240,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(point.x, point.y, sheetWidth, sheetWidth * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}
