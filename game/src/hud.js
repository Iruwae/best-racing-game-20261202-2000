// hud.js — the big DOM HUD, the track minimap, the countdown and the
// result panel. The HUD lives in the DOM (not small canvas text) so lap,
// speed, time and position stay readable in a small screenshot.

let hudLap;
let hudSpeedNum;
let hudSpeedoFill;
let hudTime;
let hudPos;
let hudSection;
let hudMinimap;
let hudCountdown;
let hudResult;
let hudResultTitle;
let hudResultDetail;
let minimapOutline = null;

function initHud() {
  hudLap = document.getElementById('hud-lap');
  hudSpeedNum = document.getElementById('hud-speed-num');
  hudSpeedoFill = document.getElementById('speedo-fill');
  hudTime = document.getElementById('hud-time');
  hudPos = document.getElementById('hud-pos');
  hudSection = document.getElementById('hud-section');
  hudMinimap = document.getElementById('minimap');
  hudCountdown = document.getElementById('countdown');
  hudResult = document.getElementById('result');
  hudResultTitle = document.getElementById('result-title');
  hudResultDetail = document.getElementById('result-detail');
}

function formatRaceTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const cents = Math.floor((seconds * 100) % 100);
  return String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0') + '.' + String(cents).padStart(2, '0');
}

function updateHud(game) {
  const speedKmh = Math.round((game.speed / MAX_SPEED) * 320);
  hudLap.textContent = 'LAP ' + Math.min(game.lap, TOTAL_LAPS) + '/' + TOTAL_LAPS;
  hudSpeedNum.textContent = String(speedKmh);
  hudSpeedoFill.style.width = Math.round((game.speed / MAX_SPEED) * 100) + '%';
  hudTime.textContent = formatRaceTime(game.raceTime);
  const pos = racePosition(game);
  hudPos.textContent = 'POS ' + pos + '/4';
  hudPos.classList.toggle('leading', pos === 1);
  hudSection.textContent = sectionNameAt(game.track, findSegment(game.track.segments, game.position).index);
  drawMinimap(game);
}

function buildMinimapOutline(track) {
  const points = [];
  let x = 0;
  for (let i = 0; i < track.segments.length; i++) {
    points.push({ x: x, y: i });
    x += track.segments[i].curve;
  }
  return points;
}

function minimapPoint(outline, segFloat) {
  const total = outline.length;
  const wrapped = ((segFloat % total) + total) % total;
  const i0 = Math.floor(wrapped) % total;
  const i1 = (i0 + 1) % total;
  const f = wrapped - Math.floor(wrapped);
  return {
    x: outline[i0].x + (outline[i1].x - outline[i0].x) * f,
    y: outline[i0].y + (outline[i1].y - outline[i0].y) * f
  };
}

function drawMinimap(game) {
  const ctx = hudMinimap.getContext('2d');
  const w = hudMinimap.width;
  const h = hudMinimap.height;
  if (!minimapOutline) minimapOutline = buildMinimapOutline(game.track);
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of minimapOutline) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
  }
  const spanX = Math.max(maxX - minX, 1);
  const spanY = game.track.segments.length;
  const scale = Math.min((w - 24) / spanX, (h - 24) / spanY);
  const ox = (w - spanX * scale) / 2 - minX * scale;
  const oy = (h - spanY * scale) / 2;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(10, 10, 26, 0.55)';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f2f2f2';
  ctx.lineWidth = 2;
  ctx.beginPath();
  minimapOutline.forEach(function (p, i) {
    const px = ox + p.x * scale;
    const py = oy + p.y * scale;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
  ctx.stroke();
  // start / finish tick at segment 0, plus a small white tick marking
  // the halfway point of the lap so the minimap reads as a circuit
  const start = minimapPoint(minimapOutline, 0);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(ox + start.x * scale - 3, oy + start.y * scale - 3, 6, 6);
  const half = minimapPoint(minimapOutline, game.track.segments.length / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(ox + half.x * scale - 2, oy + half.y * scale - 2, 4, 4);
  // player dot, then rival dots
  drawMinimapDot(ctx, ox, oy, scale, game.position / SEGMENT_LENGTH, '#ff2a1e', 4);
  for (const rival of game.rivals) {
    drawMinimapDot(ctx, ox, oy, scale, rival.z / SEGMENT_LENGTH, rival.color, 3);
  }
}

function drawMinimapDot(ctx, ox, oy, scale, segFloat, color, radius) {
  const p = minimapPoint(minimapOutline, segFloat);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(ox + p.x * scale, oy + p.y * scale, radius, 0, Math.PI * 2);
  ctx.fill();
}

function showCountdown(text) {
  if (!text) {
    hudCountdown.textContent = '';
    hudCountdown.classList.add('hidden');
    return;
  }
  hudCountdown.textContent = text;
  hudCountdown.classList.remove('hidden');
}

function showResult(game, position) {
  const placeNames = ['', '1st', '2nd', '3rd', '4th'];
  hudResultTitle.textContent = position === 1 ? 'YOU WIN — 1st PLACE' : 'FINISH — ' + placeNames[position] + ' PLACE';
  hudResultDetail.textContent = '3 laps in ' + formatRaceTime(game.raceTime) + '  ·  Press R to race again';
  hudResult.classList.remove('hidden');
}

function hideResult() {
  hudResult.classList.add('hidden');
}
