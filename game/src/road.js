// road.js — draws the sunset sky and projects the track, segment by segment.
// One segment at a time, far to near, each drawn as flat polygons on the
// canvas: grass, rumble strips, asphalt, lane dashes, then a fog wash.

const SKY_COLORS = ['#1b0f3b', '#5b2a6e', '#c94b6d', '#ff7e5f', '#feb47b'];
const FOG_COLOR = '#e8956d';

function exponentialFog(distance, density) {
  return 1 / Math.exp(distance * distance * density);
}

function projectPoint(point, cameraX, cameraY, cameraZ, width, height) {
  point.camera.x = (point.world.x || 0) - cameraX;
  point.camera.y = (point.world.y || 0) - cameraY;
  point.camera.z = (point.world.z || 0) - cameraZ;
  point.screen.scale = CAMERA_DEPTH / point.camera.z;
  point.screen.x = Math.round((width / 2) + (point.screen.scale * point.camera.x * width / 2));
  point.screen.y = Math.round((height / 2) - (point.screen.scale * point.camera.y * height / 2));
  point.screen.w = Math.round((point.screen.scale * ROAD_WIDTH * width / 2));
}

function drawPolygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function drawRidge(ctx, width, height, offset, baseY, amplitude, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, height * 0.62);
  for (let x = 0; x <= width; x += 16) {
    const y = baseY
      + Math.sin((x + offset * 900) * 0.006) * amplitude
      + Math.sin((x + offset * 900) * 0.017) * amplitude * 0.4;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, height * 0.62);
  ctx.closePath();
  ctx.fill();
}

function renderSky(ctx, width, height, skyOffset) {
  const gradient = ctx.createLinearGradient(0, 0, 0, height * 0.62);
  gradient.addColorStop(0, SKY_COLORS[0]);
  gradient.addColorStop(0.35, SKY_COLORS[1]);
  gradient.addColorStop(0.62, SKY_COLORS[2]);
  gradient.addColorStop(0.85, SKY_COLORS[3]);
  gradient.addColorStop(1, SKY_COLORS[4]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height * 0.62);
  // low sun with a warm glow
  const sunX = width * 0.68 - skyOffset * 40;
  const sunY = height * 0.30;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150);
  glow.addColorStop(0, 'rgba(255, 214, 120, 0.9)');
  glow.addColorStop(0.4, 'rgba(255, 150, 80, 0.45)');
  glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffd678';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 46, 0, Math.PI * 2);
  ctx.fill();
  // two parallax ridges under the sun
  drawRidge(ctx, width, height, skyOffset * 0.12, height * 0.52, 46, '#3a1c5e');
  drawRidge(ctx, width, height, skyOffset * 0.3, height * 0.58, 30, '#241040');
  // warm horizon glow where the sky meets the road
  const horizon = ctx.createLinearGradient(0, height * 0.56, 0, height * 0.64);
  horizon.addColorStop(0, 'rgba(255, 180, 110, 0)');
  horizon.addColorStop(0.5, 'rgba(255, 180, 110, 0.35)');
  horizon.addColorStop(1, 'rgba(255, 180, 110, 0)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, height * 0.56, width, height * 0.08);
}

function drawCheckerLine(ctx, p1, p2) {
  const cols = 12;
  for (let i = 0; i < cols; i++) {
    const t0 = i / cols;
    const t1 = (i + 1) / cols;
    const x1b = p1.x - p1.w + 2 * p1.w * t0;
    const x1t = p1.x - p1.w + 2 * p1.w * t1;
    const x2b = p2.x - p2.w + 2 * p2.w * t0;
    const x2t = p2.x - p2.w + 2 * p2.w * t1;
    drawPolygon(ctx, x1b, p1.y, x1t, p1.y, x2t, p2.y, x2b, p2.y, i % 2 === 0 ? '#111111' : '#ffffff');
  }
}

function drawStartGantry(ctx, p1) {
  const roadW = p1.w;
  if (roadW < 60) return;
  const topY = p1.y - roadW * 0.42;
  const fontSize = clamp(roadW * 0.08, 12, 30);
  ctx.fillStyle = '#222233';
  ctx.fillRect(p1.x - roadW * 1.15, topY, 10, p1.y - topY);
  ctx.fillRect(p1.x + roadW * 1.15 - 10, topY, 10, p1.y - topY);
  ctx.fillStyle = '#ffd23f';
  ctx.fillRect(p1.x - roadW * 1.15, topY - 26, roadW * 2.3, 26);
  for (let i = 0; i < 16; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#111111' : '#ffffff';
    ctx.fillRect(p1.x - roadW * 1.15 + (roadW * 2.3 * i) / 16, topY - 26, (roadW * 2.3) / 16, 8);
  }
  ctx.fillStyle = '#1b1b2a';
  ctx.font = 'bold ' + Math.round(fontSize) + 'px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SUNSET RIDGE GP', p1.x, topY - 9);
}

function drawRoadSegment(ctx, width, segment) {
  const p1 = segment.p1.screen;
  const p2 = segment.p2.screen;
  const light = segment.color === 'light';
  // grass band
  ctx.fillStyle = light ? '#3f8f4f' : '#3a8348';
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  // red / white rumble strips
  const rumble = light ? '#e8e8e8' : '#c83232';
  drawPolygon(ctx, p1.x - p1.w * 1.22, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w * 1.22, p2.y, rumble);
  drawPolygon(ctx, p1.x + p1.w * 1.22, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w * 1.22, p2.y, rumble);
  // asphalt
  drawPolygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, light ? '#5a5a60' : '#54545a');
  // checkered start / finish line plus gantry on segment 0
  if (segment.index === 0) {
    drawCheckerLine(ctx, p1, p2);
    drawStartGantry(ctx, p1);
  }
  // dashed lane lines on light segments
  if (light) {
    const laneW1 = (p1.w * 2) / LANES;
    const laneW2 = (p2.w * 2) / LANES;
    for (let lane = 1; lane < LANES; lane++) {
      const x1 = p1.x - p1.w + laneW1 * lane;
      const x2 = p2.x - p2.w + laneW2 * lane;
      drawPolygon(ctx, x1 - p1.w * 0.02, p1.y, x1 + p1.w * 0.02, p1.y, x2 + p2.w * 0.02, p2.y, x2 - p2.w * 0.02, p2.y, '#f5f5f5');
    }
  }
  // fog wash toward the horizon
  if (segment.fog < 1) {
    ctx.globalAlpha = 1 - segment.fog;
    ctx.fillStyle = FOG_COLOR;
    ctx.fillRect(0, p2.y, width, p1.y - p2.y);
    ctx.globalAlpha = 1;
  }
}

function renderRoad(ctx, game, width, height, frameId) {
  const track = game.track;
  const segments = track.segments;
  const baseSegment = findSegment(segments, game.position);
  const basePercent = percentRemaining(game.position, SEGMENT_LENGTH);
  const playerZ = CAMERA_HEIGHT * CAMERA_DEPTH;
  const playerSegment = findSegment(segments, game.position + playerZ);
  const playerPercent = percentRemaining(game.position + playerZ, SEGMENT_LENGTH);
  const playerY = interpolate(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
  let maxy = height;
  let x = 0;
  let dx = -(baseSegment.curve * basePercent);
  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = segments[(baseSegment.index + n) % segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.fog = exponentialFog(n / DRAW_DISTANCE, FOG_DENSITY);
    segment.clip = maxy;
    const cameraZ = game.position - (segment.looped ? track.trackLength : 0);
    projectPoint(segment.p1, (game.playerX * ROAD_WIDTH) - x, playerY + CAMERA_HEIGHT, cameraZ, width, height);
    projectPoint(segment.p2, (game.playerX * ROAD_WIDTH) - x - dx, playerY + CAMERA_HEIGHT, cameraZ, width, height);
    x = x + dx;
    dx = dx + segment.curve;
    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxy) continue;
    segment.projectedFrame = frameId;
    drawRoadSegment(ctx, width, segment);
    maxy = segment.p1.screen.y;
  }
}
