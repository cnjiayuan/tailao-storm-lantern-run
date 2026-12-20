// The little night tourer seen from behind: cream fuselage picked out
// by moonlight, teal wing tips, a blurred propeller disc, nav strobes
// that flash hard against the dark, and — new this round — a landing
// light the pilot can switch on (L) that throws a cone ahead of the
// nose and picks the lanterns out of the black.

function lightGlow(ctx, x, y, colour, radius) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, colour);
  halo.addColorStop(0.35, `${colour}cc`);
  halo.addColorStop(1, `${colour}00`);
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawPropeller(ctx, time, throttle) {
  const discRadius = 74;
  const disc = ctx.createRadialGradient(0, -118, 6, 0, -118, discRadius);
  disc.addColorStop(0, 'rgba(30,34,44,0.05)');
  disc.addColorStop(0.78, 'rgba(40,46,60,0.18)');
  disc.addColorStop(0.94, 'rgba(120,134,160,0.3)');
  disc.addColorStop(1, 'rgba(120,134,160,0)');
  ctx.fillStyle = disc;
  ctx.beginPath();
  ctx.ellipse(0, -118, discRadius, discRadius * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, -118);
  ctx.rotate(time * (14 + throttle * 26));
  ctx.fillStyle = 'rgba(200,214,235,0.28)';
  for (const side of [1, -1]) {
    ctx.beginPath();
    ctx.ellipse(side * 38, 0, 38, 4.6, side * 0.06, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawWing(ctx, time) {
  const paint = ctx.createLinearGradient(-215, 0, 215, 0);
  paint.addColorStop(0, '#14524e');
  paint.addColorStop(0.18, '#1d6f6a');
  paint.addColorStop(0.42, '#cbbd9c');
  paint.addColorStop(0.58, '#ddd0ac');
  paint.addColorStop(0.82, '#1d6f6a');
  paint.addColorStop(1, '#14524e');
  ctx.fillStyle = paint;
  ctx.beginPath();
  ctx.moveTo(-215, -6);
  ctx.quadraticCurveTo(-120, -26, -34, -30);
  ctx.lineTo(34, -30);
  ctx.quadraticCurveTo(120, -26, 215, -6);
  ctx.quadraticCurveTo(218, 4, 206, 8);
  ctx.quadraticCurveTo(110, 20, 30, 22);
  ctx.lineTo(-30, 22);
  ctx.quadraticCurveTo(-110, 20, -206, 8);
  ctx.quadraticCurveTo(-218, 4, -215, -6);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(30,40,54,0.35)';
  ctx.lineWidth = 1.4;
  for (let rib = -9; rib <= 9; rib += 1) {
    if (rib === 0) continue;
    const ribX = rib * 21;
    ctx.beginPath();
    ctx.moveTo(ribX, -24 + Math.abs(rib) * 1.9);
    ctx.lineTo(ribX * 1.02, 14 - Math.abs(rib) * 0.7);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(16,44,44,0.5)';
  ctx.beginPath();
  ctx.moveTo(-206, 2);
  ctx.quadraticCurveTo(0, 18, 206, 2);
  ctx.stroke();

  for (const side of [-1, 1]) {
    ctx.fillStyle = '#e8b64c';
    ctx.beginPath();
    ctx.ellipse(side * 148, -4, 17, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8433a';
    ctx.beginPath();
    ctx.ellipse(side * 148, -4, 9.5, 5.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const strobe = (time * 1.4) % 1 < 0.12;
  lightGlow(ctx, -213, 0, '#ff4a3d', strobe ? 26 : 10);
  lightGlow(ctx, 213, 0, '#3dff7a', strobe ? 26 : 10);
  return strobe;
}

function drawFuselage(ctx) {
  const skin = ctx.createLinearGradient(-30, 0, 30, 0);
  skin.addColorStop(0, '#5d4c34');
  skin.addColorStop(0.3, '#b3a37f');
  skin.addColorStop(0.52, '#e6dcc0');
  skin.addColorStop(0.78, '#a08e68');
  skin.addColorStop(1, '#54432c');
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.moveTo(0, -132);
  ctx.bezierCurveTo(26, -124, 31, -84, 27, -34);
  ctx.bezierCurveTo(24, 18, 15, 74, 7, 118);
  ctx.quadraticCurveTo(0, 130, -7, 118);
  ctx.bezierCurveTo(-15, 74, -24, 18, -27, -34);
  ctx.bezierCurveTo(-31, -84, -26, -124, 0, -132);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1a5a54';
  ctx.beginPath();
  ctx.moveTo(-27, -52);
  ctx.quadraticCurveTo(0, -42, 27, -52);
  ctx.lineTo(26, -34);
  ctx.quadraticCurveTo(0, -25, -26, -34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#22756d';
  ctx.beginPath();
  ctx.ellipse(0, -112, 24, 20, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f7ecd2';
  ctx.beginPath();
  ctx.ellipse(0, -126, 9, 11, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(40,34,28,0.8)';
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(side * 17, -98, 4, 7, side * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawCanopy(ctx) {
  const glass = ctx.createLinearGradient(-16, -78, 16, -30);
  glass.addColorStop(0, '#cfe0f4');
  glass.addColorStop(0.35, '#5d94b8');
  glass.addColorStop(0.75, '#1d4258');
  glass.addColorStop(1, '#122a3e');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(0, -82);
  ctx.bezierCurveTo(16, -78, 19, -58, 16, -38);
  ctx.quadraticCurveTo(0, -30, -16, -38);
  ctx.bezierCurveTo(-19, -58, -16, -78, 0, -82);
  ctx.closePath();
  ctx.fill();

  // The instrument glow lights the pilot from below at night.
  ctx.fillStyle = 'rgba(20,26,34,0.8)';
  ctx.beginPath();
  ctx.ellipse(0, -52, 7.5, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(125,255,176,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, -44, 6, 3.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(230,240,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-11, -74);
  ctx.quadraticCurveTo(-15, -56, -12, -42);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(20,36,48,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-17, -58);
  ctx.quadraticCurveTo(0, -52, 17, -58);
  ctx.stroke();
}

function drawTail(ctx, strobe) {
  ctx.fillStyle = '#1d6f6a';
  ctx.beginPath();
  ctx.moveTo(-74, 104);
  ctx.quadraticCurveTo(0, 92, 74, 104);
  ctx.quadraticCurveTo(76, 114, 64, 116);
  ctx.quadraticCurveTo(0, 124, -64, 116);
  ctx.quadraticCurveTo(-76, 114, -74, 104);
  ctx.closePath();
  ctx.fill();

  const finPaint = ctx.createLinearGradient(0, 60, 0, 122);
  finPaint.addColorStop(0, '#c99a35');
  finPaint.addColorStop(0.55, '#a04c2f');
  finPaint.addColorStop(1, '#6e2c24');
  ctx.fillStyle = finPaint;
  ctx.beginPath();
  ctx.moveTo(0, 58);
  ctx.quadraticCurveTo(10, 84, 9, 120);
  ctx.lineTo(-9, 120);
  ctx.quadraticCurveTo(-10, 84, 0, 58);
  ctx.closePath();
  ctx.fill();
  lightGlow(ctx, 0, 124, '#ffffff', strobe ? 22 : 8);
}

function drawGear(ctx) {
  ctx.strokeStyle = '#33291c';
  ctx.lineWidth = 4;
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(side * 20, 8);
    ctx.lineTo(side * 44, 34);
    ctx.stroke();
    ctx.fillStyle = '#1a5a54';
    ctx.beginPath();
    ctx.ellipse(side * 47, 40, 9, 15, side * 0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#17120c';
    ctx.beginPath();
    ctx.ellipse(side * 47, 52, 7, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The landing-light cone is drawn in screen space ahead of (below, from
// the chase view) the aircraft: a soft wedge that brightens whatever it
// falls on and makes the lanterns flare as they pass through it.
function drawLandingLight(ctx, centreX, centreY, scale) {
  const cone = ctx.createRadialGradient(
    centreX, centreY - 90 * scale, 10,
    centreX, centreY + 190 * scale, 300 * scale,
  );
  cone.addColorStop(0, 'rgba(255,244,200,0.20)');
  cone.addColorStop(0.5, 'rgba(255,244,200,0.08)');
  cone.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = cone;
  ctx.beginPath();
  ctx.moveTo(centreX - 26 * scale, centreY - 96 * scale);
  ctx.lineTo(centreX + 26 * scale, centreY - 96 * scale);
  ctx.lineTo(centreX + 190 * scale, centreY + 230 * scale);
  ctx.lineTo(centreX - 190 * scale, centreY + 230 * scale);
  ctx.closePath();
  ctx.fill();
  lightGlow(ctx, centreX, centreY - 104 * scale, '#fff2c8', 30 * scale);
}

export function paintAircraft(ctx, centreX, centreY, scale, roll, pitch, time, throttle, landingLight = false) {
  if (landingLight) drawLandingLight(ctx, centreX, centreY, scale);
  ctx.save();
  ctx.translate(centreX, centreY);
  ctx.rotate(roll * 0.92);
  ctx.scale(scale, scale * (1 - Math.abs(pitch) * 0.18));
  ctx.translate(0, Math.sin(time * 2.1) * 2.2);
  drawPropeller(ctx, time, throttle);
  const strobe = drawWing(ctx, time);
  drawFuselage(ctx);
  drawCanopy(ctx);
  drawTail(ctx, strobe);
  drawGear(ctx);
  ctx.restore();
}
