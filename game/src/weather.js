// Night weather: a sea breeze under a building storm. Away from the
// cells the air is smooth and cool; near one the wind veers, gusts stack
// up and the rain shaft shoves the little tourer sideways and down.
// Holding a gate line inside a cell is the hardest flying in the game.

import { clamp, NIGHT } from './config.js';
import { stormAt } from './missions.js';

const NIGHT_BREEZE = {
  baseX: -2.4,
  baseZ: 1.1,
  gustPeriod: 13,
  gustStrength: 2.2,
};

export function windAt(pos, time, cells) {
  const gustPhase = Math.sin((time / NIGHT_BREEZE.gustPeriod) * Math.PI * 2 + pos.z * 0.0006);
  const gust = gustPhase * NIGHT_BREEZE.gustStrength;
  const altitudeFactor = clamp(0.55 + pos.y / 900, 0.55, 1.35);
  let windX = (NIGHT_BREEZE.baseX + gust * 0.7) * altitudeFactor;
  let windZ = (NIGHT_BREEZE.baseZ + gust * 0.35) * altitudeFactor;
  let lift = Math.sin(pos.x * 0.0016 + time * 0.35) * Math.cos(pos.z * 0.0011) * 1.6 * altitudeFactor;
  let gusting = Math.abs(gustPhase) > 0.82;

  const storm = cells ? stormAt(cells, pos, time) : null;
  if (storm) {
    // Inside a cell the wind curls around the shaft: a rotating shove
    // plus a downdraught that deepens toward the core.
    const { centre, depth } = storm;
    const dx = pos.x - centre.x;
    const dz = pos.z - centre.z;
    const dist = Math.max(60, Math.hypot(dx, dz));
    const swirl = depth * 11;
    windX += (-dz / dist) * swirl + Math.sin(time * 2.3) * depth * 3;
    windZ += (dx / dist) * swirl + Math.cos(time * 1.9) * depth * 3;
    lift -= depth * 7.5;
    gusting = true;
  }
  return { x: windX, z: windZ, lift, gusting, storm };
}

export function windDrift(state, time, dt, cells) {
  const wind = windAt(state, time, cells);
  return {
    dx: wind.x * dt,
    dz: wind.z * dt,
    dy: wind.lift * dt,
    gusting: wind.gusting,
    stormDepth: wind.storm ? wind.storm.depth : 0,
  };
}

export function crosswindLabel(state, time, cells) {
  const wind = windAt(state, time, cells);
  const rightX = Math.cos(state.heading);
  const rightZ = Math.sin(state.heading);
  const across = wind.x * rightX + wind.z * rightZ;
  const knotsAcross = Math.round(Math.abs(across) * 1.94384);
  if (wind.storm) return `storm ${knotsAcross}kt`;
  if (knotsAcross < 2) return 'calm';
  return across > 0 ? `${knotsAcross}kt from left` : `${knotsAcross}kt from right`;
}

export function turbulenceShake(state, time, cells) {
  const wind = windAt(state, time, cells);
  const lowOverRidges = state.agl < 220 ? 1 : 0.35;
  const buffet = Math.sin(time * 7.3) * Math.sin(time * 3.1 + 1.4);
  let shake = buffet * (wind.gusting ? 0.012 : 0.004) * lowOverRidges;
  if (wind.storm) {
    shake += Math.sin(time * 11.7) * NIGHT.stormShake * wind.storm.depth;
  }
  return shake;
}
