// Instruments for the night run: speed and altitude tapes, a heading
// ribbon with a lighthouse marker, attitude ball, gate tracker, score —
// plus what round two adds: a lantern tally, a storm warning banner
// that names the cell you are inside, and the lit cockpit dashboard
// with round gauges, warning lamps (STALL / STORM / GATE) and a yoke
// that answers the pilot's hands.

import { PALETTE, feet, knots, headingDegrees, wrapAngle } from './config.js';
import { LIGHTHOUSE } from './terrain.js';

const HUD_DIM = 'rgba(217,232,255,0.55)';
const HUD_GOLD = '#ffb63d';
const HUD_CYAN = '#53e6d8';
const HUD_LANTERN = '#ff9d45';

function glassPanel(ctx, x, y, width, height, radius = 12) {
  ctx.fillStyle = PALETTE.panel;
  ctx.strokeStyle = 'rgba(170,200,255,0.32)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fill();
  ctx.stroke();
}

function verticalTape(ctx, x, y, width, height, value, step, label, unit) {
  glassPanel(ctx, x, y, width, height);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 12);
  ctx.clip();
  ctx.fillStyle = HUD_DIM;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + width / 2, y + 16);
  const centreY = y + height / 2 + 8;
  const base = Math.round(value / step) * step;
  ctx.font = '600 13px ui-monospace, monospace';
  for (let k = -3; k <= 3; k += 1) {
    const tickValue = base + k * step;
    const tickY = centreY - ((tickValue - value) / step) * 26;
    if (tickY < y + 22 || tickY > y + height - 6) continue;
    ctx.fillStyle = k === 0 ? PALETTE.hud : HUD_DIM;
    ctx.fillText(String(Math.round(tickValue)), x + width / 2, tickY + 4);
    ctx.fillRect(x + 8, tickY, 10, 1.6);
    ctx.fillRect(x + width - 18, tickY, 10, 1.6);
  }
  ctx.restore();

  ctx.fillStyle = HUD_GOLD;
  ctx.beginPath();
  ctx.roundRect(x + width / 2 - 30, centreY - 13, 60, 26, 6);
  ctx.fill();
  ctx.fillStyle = '#241708';
  ctx.font = '800 16px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.round(value)), x + width / 2, centreY + 6);
  ctx.fillStyle = HUD_DIM;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.fillText(unit, x + width / 2, y + height - 7);
}

function headingRibbon(ctx, width, state) {
  const ribbonWidth = 340;
  const ribbonX = width / 2 - ribbonWidth / 2;
  const degrees = headingDegrees(state.heading);
  glassPanel(ctx, ribbonX, 16, ribbonWidth, 44);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(ribbonX, 16, ribbonWidth, 44, 12);
  ctx.clip();
  ctx.font = '700 14px ui-monospace, monospace';
  ctx.textAlign = 'center';
  const compassNames = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
  for (let offset = -60; offset <= 60; offset += 15) {
    const mark = (((Math.round(degrees / 15) * 15 + offset) % 360) + 360) % 360;
    const markX = width / 2 + (offset - (degrees % 15)) * 4.4;
    ctx.fillStyle = compassNames[mark] ? HUD_GOLD : HUD_DIM;
    ctx.fillText(compassNames[mark] || String(Math.round(mark / 10)), markX, 44);
    ctx.fillRect(markX - 0.8, 50, 1.6, 7);
  }
  // The lighthouse bearing rides the ribbon as a small white diamond:
  // line it up with the centre caret and you are pointed at the strip.
  const lightBearing = Math.atan2(LIGHTHOUSE.x - state.x, -(LIGHTHOUSE.z - state.z));
  const rel = wrapAngle(lightBearing - state.heading);
  if (Math.abs(rel) < 1.05) {
    const lx = width / 2 + (rel * 180 / Math.PI) * 4.4;
    ctx.fillStyle = '#fff6dc';
    ctx.beginPath();
    ctx.moveTo(lx, 20);
    ctx.lineTo(lx + 5, 27);
    ctx.lineTo(lx, 34);
    ctx.lineTo(lx - 5, 27);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.fillStyle = HUD_GOLD;
  ctx.beginPath();
  ctx.moveTo(width / 2 - 7, 62);
  ctx.lineTo(width / 2 + 7, 62);
  ctx.lineTo(width / 2, 72);
  ctx.closePath();
  ctx.fill();
  ctx.font = '800 15px ui-monospace, monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`${String(degrees).padStart(3, '0')}°`, width / 2, 92);
}

function scorePanels(ctx, width, state) {
  glassPanel(ctx, 18, 16, 268, 74);
  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_DIM;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('GATES', 34, 38);
  ctx.fillText('LANTERNS', 118, 38);
  ctx.fillText('SCORE', 202, 38);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(`${state.gatesPassed}/${state.gatesTotal}`, 34, 68);
  ctx.fillStyle = HUD_LANTERN;
  ctx.fillText(`${state.lanternsTaken}/${state.lanternsTotal}`, 118, 68);
  ctx.fillStyle = HUD_GOLD;
  ctx.fillText(String(state.score), 202, 68);

  glassPanel(ctx, width - 214, 16, 196, 74);
  ctx.fillStyle = HUD_DIM;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText('TIME', width - 198, 38);
  ctx.fillText('NEXT GATE', width - 118, 38);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 24px ui-monospace, monospace';
  ctx.fillText(clockText(state.time), width - 198, 68);
  ctx.fillStyle = HUD_CYAN;
  const gateText = state.nextGateDist == null ? '—' : `${Math.round(state.nextGateDist)}m`;
  ctx.fillText(gateText, width - 118, 68);
}

function throttlePanel(ctx, width, height, state) {
  glassPanel(ctx, width - 150, height - 128, 132, 110);
  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_DIM;
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillText(state.landingLight ? 'THROTTLE · LIGHT ON' : 'THROTTLE', width - 136, height - 106);
  ctx.fillStyle = 'rgba(217,232,255,0.2)';
  ctx.beginPath();
  ctx.roundRect(width - 136, height - 98, 104, 12, 6);
  ctx.fill();
  const barPaint = ctx.createLinearGradient(width - 136, 0, width - 32, 0);
  barPaint.addColorStop(0, HUD_CYAN);
  barPaint.addColorStop(1, HUD_GOLD);
  ctx.fillStyle = barPaint;
  ctx.beginPath();
  ctx.roundRect(width - 136, height - 98, 104 * state.throttle, 12, 6);
  ctx.fill();
  ctx.fillStyle = HUD_DIM;
  ctx.fillText('VERT SPEED', width - 136, height - 64);
  ctx.fillStyle = PALETTE.hud;
  ctx.font = '800 17px ui-monospace, monospace';
  const fpm = Math.round(state.vy * 196.85);
  ctx.fillText(`${fpm >= 0 ? '+' : ''}${fpm} fpm`, width - 136, height - 40);
}

function warningBanners(ctx, width, height, state) {
  const pulse = 0.72 + 0.28 * Math.abs(Math.sin(performance.now() / 180));
  ctx.textAlign = 'center';
  if (state.stall) {
    ctx.fillStyle = `rgba(200,40,30,${pulse})`;
    ctx.beginPath();
    ctx.roundRect(width / 2 - 92, height * 0.2, 184, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText('⚠ STALL', width / 2, height * 0.2 + 27);
  } else if (state.stormDepth > 0.25) {
    ctx.fillStyle = `rgba(40,80,160,${0.55 + pulse * 0.3})`;
    ctx.beginPath();
    ctx.roundRect(width / 2 - 150, height * 0.2, 300, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#dbe9ff';
    ctx.font = '800 19px system-ui, sans-serif';
    ctx.fillText('⛈ STORM CELL — HOLD HER STEADY', width / 2, height * 0.2 + 27);
  } else if (state.agl < 60 && state.vy < -4) {
    ctx.fillStyle = `rgba(200,110,20,${pulse})`;
    ctx.beginPath();
    ctx.roundRect(width / 2 - 118, height * 0.2, 236, 40, 10);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 20px system-ui, sans-serif';
    ctx.fillText(`⚠ PULL UP · ${Math.max(0, Math.round(state.agl))}m`, width / 2, height * 0.2 + 27);
  }

  if (state.message && state.messageT > 0) {
    ctx.globalAlpha = Math.min(1, state.messageT);
    ctx.fillStyle = HUD_GOLD;
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.55)';
    ctx.shadowBlur = 12;
    ctx.fillText(state.message, width / 2, height * 0.24);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }

  if (state.gateBearing != null && Math.abs(state.gateBearing) > 0.16) {
    const direction = Math.sign(state.gateBearing);
    ctx.save();
    ctx.translate(width / 2 + direction * 150, height * 0.42);
    ctx.rotate((direction * Math.PI) / 2);
    ctx.fillStyle = 'rgba(255,182,61,0.9)';
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(11, 8);
    ctx.lineTo(0, 2);
    ctx.lineTo(-11, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function paintHud(ctx, width, height, state) {
  if (!state.cockpit) {
    verticalTape(ctx, 18, height * 0.3, 92, 190, knots(state.speed), 20, 'SPEED', 'knots');
    verticalTape(ctx, width - 110, height * 0.3, 92, 190, Math.max(0, feet(state.y)), 200, 'ALTITUDE', 'feet');
    attitudeBall(ctx, 84, height - 84, 52, state.roll, state.pitch);
    throttlePanel(ctx, width, height, state);
  }
  headingRibbon(ctx, width, state);
  scorePanels(ctx, width, state);
  warningBanners(ctx, width, height, state);
}

export function attitudeBall(ctx, centreX, centreY, radius, roll, pitch) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.translate(centreX, centreY);
  ctx.rotate(-roll);
  const horizonOffset = pitch * radius * 1.1;
  ctx.fillStyle = '#274b74';
  ctx.fillRect(-radius * 1.6, -radius * 1.6 + horizonOffset, radius * 3.2, radius * 1.6);
  ctx.fillStyle = '#3a2c1c';
  ctx.fillRect(-radius * 1.6, horizonOffset, radius * 3.2, radius * 1.6);
  ctx.fillStyle = '#cfe0f4';
  ctx.fillRect(-radius * 1.6, horizonOffset - 1.5, radius * 3.2, 3);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1.6;
  for (const rung of [-2, -1, 1, 2]) {
    const rungY = horizonOffset + rung * radius * 0.32;
    ctx.beginPath();
    ctx.moveTo(-radius * 0.34, rungY);
    ctx.lineTo(radius * 0.34, rungY);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(170,200,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = HUD_GOLD;
  ctx.lineWidth = 3.4;
  ctx.beginPath();
  ctx.moveTo(centreX - 26, centreY);
  ctx.lineTo(centreX - 8, centreY);
  ctx.lineTo(centreX, centreY + 7);
  ctx.lineTo(centreX + 8, centreY);
  ctx.lineTo(centreX + 26, centreY);
  ctx.stroke();
  ctx.fillStyle = HUD_DIM;
  ctx.font = '600 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ATTITUDE', centreX, centreY + radius + 15);
}

export function clockText(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.floor(seconds % 60);
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function roundGauge(ctx, centreX, centreY, radius, label, value, min, max, unit) {
  const face = ctx.createRadialGradient(
    centreX - radius * 0.3, centreY - radius * 0.3, radius * 0.1,
    centreX, centreY, radius,
  );
  face.addColorStop(0, '#24384a');
  face.addColorStop(1, '#0a141f');
  ctx.fillStyle = face;
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(170,200,255,0.55)';
  ctx.lineWidth = 2.4;
  ctx.stroke();

  ctx.fillStyle = 'rgba(217,232,255,0.85)';
  ctx.font = `700 ${Math.max(9, radius * 0.2)}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  for (let tick = 0; tick <= 10; tick += 1) {
    const angle = Math.PI * 0.75 + (tick / 10) * Math.PI * 1.5;
    const innerX = centreX + Math.cos(angle) * radius * 0.78;
    const innerY = centreY + Math.sin(angle) * radius * 0.78;
    const outerX = centreX + Math.cos(angle) * radius * 0.92;
    const outerY = centreY + Math.sin(angle) * radius * 0.92;
    ctx.strokeStyle = 'rgba(217,232,255,0.8)';
    ctx.lineWidth = tick % 5 === 0 ? 3 : 1.6;
    ctx.beginPath();
    ctx.moveTo(innerX, innerY);
    ctx.lineTo(outerX, outerY);
    ctx.stroke();
    if (tick % 2 === 0) {
      const tickValue = Math.round(min + ((max - min) * tick) / 10);
      const shown = unit === 'deg' ? tickValue / 10 : tickValue;
      ctx.fillText(
        String(shown),
        centreX + Math.cos(angle) * radius * 0.6,
        centreY + Math.sin(angle) * radius * 0.6 + 4,
      );
    }
  }

  const fraction = Math.min(1, Math.max(0, (value - min) / (max - min)));
  const needleAngle = Math.PI * 0.75 + fraction * Math.PI * 1.5;
  ctx.strokeStyle = HUD_GOLD;
  ctx.lineWidth = 3.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(centreX - Math.cos(needleAngle) * radius * 0.18, centreY - Math.sin(needleAngle) * radius * 0.18);
  ctx.lineTo(centreX + Math.cos(needleAngle) * radius * 0.82, centreY + Math.sin(needleAngle) * radius * 0.82);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(centreX, centreY, radius * 0.11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(217,232,255,0.75)';
  ctx.font = `700 ${Math.max(8, radius * 0.17)}px system-ui, sans-serif`;
  ctx.fillText(label, centreX, centreY + radius * 0.6);
  ctx.fillText(unit, centreX, centreY + radius * 0.8);
}

export function paintCockpit(ctx, width, height, state, controls) {
  const dashY = height * 0.7;
  ctx.fillStyle = '#101c28';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(width * 0.16, 0);
  ctx.lineTo(width * 0.3, dashY);
  ctx.lineTo(0, dashY + 30);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(width, 0);
  ctx.lineTo(width * 0.84, 0);
  ctx.lineTo(width * 0.7, dashY);
  ctx.lineTo(width, dashY + 30);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(0, 0, width, height * 0.045);
  ctx.fillStyle = 'rgba(170,200,255,0.14)';
  ctx.fillRect(0, height * 0.045, width, 3);
  ctx.fillStyle = '#16242f';
  ctx.fillRect(width / 2 - 7, height * 0.045, 14, dashY - height * 0.045);

  const dashPaint = ctx.createLinearGradient(0, dashY, 0, height);
  dashPaint.addColorStop(0, '#26343f');
  dashPaint.addColorStop(0.18, '#1a2833');
  dashPaint.addColorStop(1, '#0d171f');
  ctx.fillStyle = dashPaint;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 26);
  ctx.quadraticCurveTo(width / 2, dashY - 34, width, dashY + 26);
  ctx.lineTo(width, height);
  ctx.lineTo(0, height);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(170,200,255,0.32)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, dashY + 26);
  ctx.quadraticCurveTo(width / 2, dashY - 34, width, dashY + 26);
  ctx.stroke();

  const gaugeY = dashY + (height - dashY) * 0.44;
  const gaugeR = Math.min(58, height * 0.082);
  roundGauge(ctx, width * 0.3, gaugeY, gaugeR, 'AIRSPEED', knots(state.speed), 0, 240, 'kt');
  attitudeBall(ctx, width * 0.42, gaugeY, gaugeR, state.roll, state.pitch);
  roundGauge(ctx, width * 0.54, gaugeY, gaugeR, 'ALTIMETER', feet(state.y) % 1000, 0, 1000, 'ft');
  roundGauge(ctx, width * 0.66, gaugeY, gaugeR, 'HEADING', headingDegrees(state.heading), 0, 360, 'deg');
  roundGauge(ctx, width * 0.78, gaugeY, gaugeR * 0.86, 'RPM', 900 + state.throttle * 1600, 0, 3000, 'rpm');

  const lamps = [
    ['STALL', state.stall, '#ff5040'],
    ['STORM', state.stormDepth > 0.25, '#8fb8ff'],
    ['GATE', state.nextGateDist != null && state.nextGateDist < 500, HUD_GOLD],
    ['LANT', state.lanternFlash > 0, HUD_LANTERN],
  ];
  lamps.forEach(([label, lit, colour], index) => {
    const lampX = width * 0.3 + index * 92;
    const lampY = dashY + 16;
    ctx.fillStyle = lit ? colour : 'rgba(255,255,255,0.12)';
    if (lit) {
      ctx.shadowColor = colour;
      ctx.shadowBlur = 14;
    }
    ctx.beginPath();
    ctx.roundRect(lampX, lampY, 76, 24, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = lit ? '#101820' : 'rgba(255,255,255,0.45)';
    ctx.font = '800 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, lampX + 38, lampY + 16);
  });

  ctx.save();
  ctx.translate(width * 0.42, height * 0.97);
  ctx.rotate(controls.roll * 0.5);
  ctx.strokeStyle = '#0a1218';
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-86, -52);
  ctx.quadraticCurveTo(-92, 6, -40, 16);
  ctx.lineTo(40, 16);
  ctx.quadraticCurveTo(92, 6, 86, -52);
  ctx.stroke();
  ctx.strokeStyle = '#33485a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-86, -52);
  ctx.quadraticCurveTo(-92, 6, -40, 16);
  ctx.lineTo(40, 16);
  ctx.quadraticCurveTo(92, 6, 86, -52);
  ctx.stroke();
  ctx.fillStyle = '#e8b64c';
  ctx.beginPath();
  ctx.arc(0, 14, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#14222c';
  ctx.beginPath();
  ctx.roundRect(width * 0.6, height * 0.88, 150, 54, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(170,200,255,0.3)';
  ctx.stroke();
  const leverX = width * 0.6 + 18 + state.throttle * 114;
  ctx.fillStyle = '#c95f3d';
  ctx.beginPath();
  ctx.arc(leverX, height * 0.88 + 27, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THROTTLE', width * 0.6 + 75, height * 0.88 - 6);
}
