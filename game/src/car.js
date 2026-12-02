// car.js — code-drawn cars: the big red player car and the three rival
// silhouettes (GT wing, touring sedan, open-wheel). No images anywhere.

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
  ctx.fill();
}

// The player car, rear view, drawn at (x, y) where y is the ground line.
// width is the car's full width on screen; it tilts a little when steering
// and its brake lights flare when braking.
function drawPlayerCar(ctx, x, y, width, braking, steer) {
  const height = width * 0.52;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(steer * 0.05);
  // ground shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, width * 0.52, height * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  // wheels
  ctx.fillStyle = '#101014';
  roundRect(ctx, -width * 0.52, -height * 0.30, width * 0.10, height * 0.30, 4);
  roundRect(ctx, width * 0.42, -height * 0.30, width * 0.10, height * 0.30, 4);
  // main body: wide low trapezoid
  ctx.fillStyle = '#d21f2b';
  ctx.beginPath();
  ctx.moveTo(-width * 0.50, 0);
  ctx.lineTo(-width * 0.44, -height * 0.55);
  ctx.lineTo(-width * 0.34, -height * 0.72);
  ctx.lineTo(width * 0.34, -height * 0.72);
  ctx.lineTo(width * 0.44, -height * 0.55);
  ctx.lineTo(width * 0.50, 0);
  ctx.closePath();
  ctx.fill();
  // lower shading stripe
  ctx.fillStyle = '#a3121d';
  ctx.fillRect(-width * 0.44, -height * 0.22, width * 0.88, height * 0.10);
  // rear window, dark glass
  ctx.fillStyle = '#141824';
  ctx.beginPath();
  ctx.moveTo(-width * 0.30, -height * 0.68);
  ctx.lineTo(-width * 0.24, -height * 0.44);
  ctx.lineTo(width * 0.24, -height * 0.44);
  ctx.lineTo(width * 0.30, -height * 0.68);
  ctx.closePath();
  ctx.fill();
  // rear wing with struts
  ctx.fillStyle = '#8f0e17';
  ctx.fillRect(-width * 0.52, -height * 0.86, width * 1.04, height * 0.10);
  ctx.fillStyle = '#d21f2b';
  ctx.fillRect(-width * 0.52, -height * 0.86, width * 1.04, height * 0.04);
  ctx.fillStyle = '#141414';
  ctx.fillRect(-width * 0.36, -height * 0.80, width * 0.05, height * 0.12);
  ctx.fillRect(width * 0.31, -height * 0.80, width * 0.05, height * 0.12);
  // tail lights flare when braking
  if (braking) {
    ctx.shadowColor = '#ff3020';
    ctx.shadowBlur = 24;
  }
  ctx.fillStyle = braking ? '#ff2a1e' : '#7d0d14';
  roundRect(ctx, -width * 0.40, -height * 0.34, width * 0.26, height * 0.09, 3);
  roundRect(ctx, width * 0.14, -height * 0.34, width * 0.26, height * 0.09, 3);
  ctx.shadowBlur = 0;
  // exhausts, tucked under the bumper
  ctx.fillStyle = '#8f8f9c';
  ctx.beginPath();
  ctx.arc(-width * 0.10, -height * 0.03, width * 0.02, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(width * 0.10, -height * 0.03, width * 0.02, 0, Math.PI * 2);
  ctx.fill();
  // rear diffuser fins under the bumper
  ctx.fillStyle = '#0c0c10';
  ctx.fillRect(-width * 0.30, -height * 0.08, width * 0.06, height * 0.08);
  ctx.fillRect(-width * 0.03, -height * 0.08, width * 0.06, height * 0.08);
  ctx.fillRect(width * 0.24, -height * 0.08, width * 0.06, height * 0.08);
  // number plate
  ctx.fillStyle = '#f2f2f2';
  ctx.font = 'bold ' + Math.round(width * 0.07) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('RIDGE 07', 0, -height * 0.10);
  ctx.restore();
}

// A rival car, rear view, in its own colour and silhouette.
function drawRivalCar(ctx, x, y, width, color, shape) {
  const height = width * 0.52;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(0, 1, width * 0.5, height * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
  if (shape === 'open') {
    // open-wheel: narrow body, exposed wheels, halo bar. The wheels sit
    // close enough to overlap the body's edges, never floating free.
    ctx.fillStyle = '#101014';
    ctx.beginPath();
    ctx.arc(-width * 0.40, -height * 0.18, width * 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(width * 0.40, -height * 0.18, width * 0.12, 0, Math.PI * 2);
    ctx.fill();
    // axle bar between the wheels, drawn before the body so the body
    // covers its middle and the wheels read as attached to the car
    ctx.fillStyle = '#101014';
    ctx.fillRect(-width * 0.40, -height * 0.24, width * 0.80, height * 0.11);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-width * 0.30, 0);
    ctx.lineTo(-width * 0.22, -height * 0.5);
    ctx.lineTo(width * 0.22, -height * 0.5);
    ctx.lineTo(width * 0.30, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#141824';
    ctx.fillRect(-width * 0.10, -height * 0.72, width * 0.20, height * 0.22);
    ctx.fillStyle = '#141414';
    ctx.fillRect(-width * 0.42, -height * 0.62, width * 0.84, height * 0.08);
  } else if (shape === 'tourer') {
    // touring sedan: roof, no big wing
    ctx.fillStyle = '#101014';
    roundRect(ctx, -width * 0.52, -height * 0.28, width * 0.09, height * 0.28, 3);
    roundRect(ctx, width * 0.43, -height * 0.28, width * 0.09, height * 0.28, 3);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-width * 0.50, 0);
    ctx.lineTo(-width * 0.46, -height * 0.5);
    ctx.lineTo(-width * 0.36, -height * 0.62);
    ctx.lineTo(width * 0.36, -height * 0.62);
    ctx.lineTo(width * 0.46, -height * 0.5);
    ctx.lineTo(width * 0.50, 0);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-width * 0.30, -height * 0.60);
    ctx.lineTo(-width * 0.22, -height * 0.92);
    ctx.lineTo(width * 0.22, -height * 0.92);
    ctx.lineTo(width * 0.30, -height * 0.60);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#141824';
    ctx.fillRect(-width * 0.19, -height * 0.88, width * 0.38, height * 0.22);
    ctx.fillStyle = '#ff2a1e';
    roundRect(ctx, -width * 0.40, -height * 0.32, width * 0.24, height * 0.07, 2);
    roundRect(ctx, width * 0.16, -height * 0.32, width * 0.24, height * 0.07, 2);
  } else {
    // GT: winged coupe, like the player car but in the rival's colour
    ctx.fillStyle = '#101014';
    roundRect(ctx, -width * 0.52, -height * 0.30, width * 0.10, height * 0.30, 4);
    roundRect(ctx, width * 0.42, -height * 0.30, width * 0.10, height * 0.30, 4);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-width * 0.50, 0);
    ctx.lineTo(-width * 0.44, -height * 0.55);
    ctx.lineTo(-width * 0.34, -height * 0.72);
    ctx.lineTo(width * 0.34, -height * 0.72);
    ctx.lineTo(width * 0.44, -height * 0.55);
    ctx.lineTo(width * 0.50, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#141824';
    ctx.beginPath();
    ctx.moveTo(-width * 0.30, -height * 0.68);
    ctx.lineTo(-width * 0.24, -height * 0.44);
    ctx.lineTo(width * 0.24, -height * 0.44);
    ctx.lineTo(width * 0.30, -height * 0.68);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#141414';
    ctx.fillRect(-width * 0.52, -height * 0.86, width * 1.04, height * 0.09);
    ctx.fillStyle = '#ff2a1e';
    roundRect(ctx, -width * 0.40, -height * 0.34, width * 0.26, height * 0.09, 3);
    roundRect(ctx, width * 0.14, -height * 0.34, width * 0.26, height * 0.09, 3);
  }
  ctx.restore();
}

// White streaks at the screen edges once the car is really moving.
function drawSpeedLines(ctx, width, height, speedPercent, frameId) {
  if (speedPercent < 0.55) return;
  const rand = mulberry32(1234 + frameId);
  const count = Math.floor((speedPercent - 0.5) * 24);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < count; i++) {
    const leftSide = i % 2 === 0;
    const x = leftSide ? rand() * width * 0.12 : width - rand() * width * 0.12;
    const y = rand() * height;
    const len = 20 + speedPercent * 90;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, y + len);
    ctx.stroke();
  }
}

// Dust kicked up behind the car when it runs off the asphalt.
function drawDust(ctx, x, y, width, frameId) {
  const rand = mulberry32(777 + frameId);
  ctx.fillStyle = 'rgba(190, 160, 120, 0.5)';
  for (let i = 0; i < 10; i++) {
    const dx = (rand() - 0.5) * width * 0.9;
    const dy = rand() * width * 0.18;
    const r = 3 + rand() * 9;
    ctx.beginPath();
    ctx.arc(x + dx, y - dy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}
