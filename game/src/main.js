// main.js — Sunset Ridge GP: game loop, driving physics, laps and rendering.
// The race auto-starts with a 3-2-1-GO countdown (no menu), runs 3 laps
// around the Sunset Ridge circuit against three AI rivals, and ends with a
// result panel. R restarts the race at any time.

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;

const game = {
  track: null,
  rivals: [],
  position: 0,
  playerX: 0,
  speed: 0,
  lap: 1,
  totalDistance: 0,
  raceTime: 0,
  state: 'countdown', // countdown | racing | finished
  countdown: 3.0,
  goFlash: 0,
  skyOffset: 0,
  shake: 0,
  offroad: false,
  braking: false,
  steer: 0,
  frozen: false,
  frameId: 0,
  finalPosition: 4
};

function resetRace() {
  game.track = game.track || buildTrack();
  game.rivals = createRivals();
  game.position = 0;
  game.playerX = 0;
  game.speed = 0;
  game.lap = 1;
  game.totalDistance = 0;
  game.raceTime = 0;
  game.state = 'countdown';
  game.countdown = 3.0;
  game.goFlash = 0;
  game.skyOffset = 0;
  game.shake = 0;
  game.frozen = false;
  hideResult();
}

function updateGame(dt) {
  const input = readInput();
  game.steer = input.steer;
  game.braking = input.brake;
  const speedPercent = game.speed / MAX_SPEED;
  const segment = findSegment(game.track.segments, game.position);
  // steering, then the curve's centrifugal push
  const dx = dt * 2 * speedPercent;
  game.playerX += dx * input.steer;
  game.playerX -= dx * speedPercent * segment.curve * CENTRIFUGAL;
  // speed: throttle, coast, brake, and the off-road penalty
  if (input.accel) game.speed += ACCEL * dt;
  else game.speed -= DECEL * dt;
  if (input.brake) game.speed += BRAKING * dt;
  game.offroad = Math.abs(game.playerX) > 1;
  if (game.offroad) {
    if (game.speed > OFFROAD_LIMIT) game.speed += OFFROAD_DECEL * dt;
    game.shake = 6;
  } else {
    game.shake = 0;
  }
  game.speed = clamp(game.speed, 0, MAX_SPEED);
  game.playerX = clamp(game.playerX, -2, 2);
  // advance along the loop; crossing the line wraps the position and adds a lap
  const previousPosition = game.position;
  game.position = increase(game.position, game.speed * dt, game.track.trackLength);
  game.totalDistance += game.speed * dt;
  if (game.position < previousPosition) {
    game.lap += 1;
    if (game.lap > TOTAL_LAPS) finishRace();
  }
  game.raceTime += dt;
  game.skyOffset += segment.curve * speedPercent * dt * 0.25;
  updateRivals(game, dt);
  checkRivalCollisions();
  if (game.goFlash > 0) game.goFlash -= dt;
}

function checkRivalCollisions() {
  for (const rival of game.rivals) {
    const dz = rival.distance - game.totalDistance;
    if (Math.abs(dz) < 220 && Math.abs(rival.offset - game.playerX) < 0.38) {
      game.speed = Math.min(game.speed, rival.speed * 0.85);
      game.playerX += game.playerX < rival.offset ? -0.12 : 0.12;
      game.shake = 8;
    }
  }
}

function finishRace() {
  game.state = 'finished';
  game.finalPosition = racePosition(game);
  showResult(game, game.finalPosition);
}

// Rivals ahead of the player, projected onto the road, far ones first so
// near ones paint over them.
function renderRivals(ctx, game, width, height) {
  const trackLength = game.track.trackLength;
  const visible = [];
  for (const rival of game.rivals) {
    let dz = rival.distance - game.totalDistance;
    if (dz < 0) dz += trackLength;
    if (dz <= 0 || dz > DRAW_DISTANCE * SEGMENT_LENGTH) continue;
    const rz = ((rival.distance % trackLength) + trackLength) % trackLength;
    const segIndex = Math.floor(rz / SEGMENT_LENGTH);
    const segment = game.track.segments[segIndex];
    if (segment.projectedFrame !== game.frameId) continue;
    const pct = (rz % SEGMENT_LENGTH) / SEGMENT_LENGTH;
    const scale = interpolate(segment.p1.screen.scale, segment.p2.screen.scale, pct);
    const screenX = interpolate(segment.p1.screen.x, segment.p2.screen.x, pct)
      + scale * (rival.offset - game.playerX) * ROAD_WIDTH * width / 2;
    const screenY = interpolate(segment.p1.screen.y, segment.p2.screen.y, pct);
    const screenW = interpolate(segment.p1.screen.w, segment.p2.screen.w, pct);
    visible.push({ rival: rival, dz: dz, x: screenX, y: screenY, w: screenW * 0.34 });
  }
  visible.sort(function (a, b) { return b.dz - a.dz; });
  for (const item of visible) {
    if (item.w < 6) continue;
    drawRivalCar(ctx, item.x, item.y, item.w, item.rival.color, item.rival.shape);
  }
}

function renderGame() {
  const width = VIEW_WIDTH;
  const height = VIEW_HEIGHT;
  ctx.clearRect(0, 0, width, height);
  ctx.save();
  if (game.shake > 0) {
    const rand = mulberry32(99 + game.frameId);
    ctx.translate((rand() - 0.5) * game.shake, (rand() - 0.5) * game.shake);
  }
  renderSky(ctx, width, height, game.skyOffset);
  renderRoad(ctx, game, width, height, game.frameId);
  renderRivals(ctx, game, width, height);
  drawSpeedLines(ctx, width, height, game.speed / MAX_SPEED, game.frameId);
  if (game.offroad && game.speed > MAX_SPEED * 0.1) {
    drawDust(ctx, width / 2, height * 0.97, width * 0.24, game.frameId);
  }
  drawPlayerCar(ctx, width / 2, height * 0.97, width * 0.24, game.braking, game.steer);
  if (game.state === 'finished') {
    // dim the scene behind the result panel
    ctx.fillStyle = 'rgba(10, 10, 26, 0.35)';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();
  updateHud(game);
  if (game.state === 'countdown') {
    const n = Math.ceil(game.countdown);
    showCountdown(n > 0 ? String(n) : 'GO!');
  } else if (game.goFlash > 0) {
    showCountdown('GO!');
  } else {
    showCountdown(null);
  }
}

let lastTimestamp = 0;

function gameLoop(timestamp) {
  requestAnimationFrame(gameLoop);
  const dt = clamp((timestamp - lastTimestamp) / 1000, 0, 1 / 30);
  lastTimestamp = timestamp;
  if (!game.frozen) {
    if (game.state === 'countdown') {
      game.countdown -= dt;
      if (game.countdown <= 0) {
        game.state = 'racing';
        game.goFlash = 1.0;
      }
    } else if (game.state === 'racing') {
      updateGame(dt);
    }
    game.frameId++;
  }
  renderGame();
}

function startGame() {
  initHud();
  resetRace();
  initInput(canvas);
  onRestart(resetRace);
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot && applyShot(game, shot)) {
    hideResult();
    // Screenshots: hide the small controls hint. At contact-sheet size it
    // is unreadable clutter, and a frozen shot state needs no controls help.
    document.getElementById('hint').style.display = 'none';
  }
  requestAnimationFrame(gameLoop);
}

startGame();
