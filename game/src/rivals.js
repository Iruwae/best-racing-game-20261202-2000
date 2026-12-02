// rivals.js — the three AI rivals: their pace, rubber-banding and lane
// wandering. Each rival runs its own race distance, so laps and positions
// are real: pass them and the POS readout moves.

const RIVAL_DEFS = [
  { name: 'Azure', color: '#2f7bff', shape: 'gt', startGap: 900, offset: -0.55, pace: 0.96 },
  { name: 'Jade', color: '#27c46b', shape: 'tourer', startGap: 1800, offset: 0.5, pace: 0.93 },
  { name: 'Amber', color: '#ffb020', shape: 'open', startGap: 2700, offset: 0.05, pace: 0.98 }
];

function createRivals() {
  return RIVAL_DEFS.map(function (def, i) {
    return {
      name: def.name,
      color: def.color,
      shape: def.shape,
      pace: def.pace,
      baseOffset: def.offset,
      phase: i * 2.1,
      distance: def.startGap,
      z: def.startGap,
      offset: def.offset,
      speed: MAX_SPEED * def.pace * 0.6,
      lap: 1
    };
  });
}

function updateRivals(game, dt) {
  const trackLength = game.track.trackLength;
  for (const rival of game.rivals) {
    // rubber band: pull a little toward the player's pace so the field
    // stays close for a whole race instead of spreading out and vanishing
    const gap = game.totalDistance - rival.distance;
    const band = clamp(gap / 6000, -0.06, 0.06);
    // rivals lift off the throttle in tight corners, so braking early pays
    const rivalSegment = findSegment(game.track.segments, rival.z);
    const cornerFactor = 1 - Math.min(Math.abs(rivalSegment.curve) * 0.04, 0.16);
    const targetSpeed = MAX_SPEED * rival.pace * (1 + band) * cornerFactor;
    if (rival.speed < targetSpeed) rival.speed += ACCEL * 0.8 * dt;
    else rival.speed -= ACCEL * 0.8 * dt;
    rival.speed = clamp(rival.speed, 0, MAX_SPEED);
    rival.distance += rival.speed * dt;
    rival.z = rival.distance % trackLength;
    rival.lap = Math.floor(rival.distance / trackLength) + 1;
    rival.offset = clamp(rival.baseOffset + Math.sin(game.raceTime * 0.35 + rival.phase) * 0.28, -0.85, 0.85);
  }
  // keep rivals from stacking on top of one another
  for (let i = 0; i < game.rivals.length; i++) {
    for (let j = i + 1; j < game.rivals.length; j++) {
      const a = game.rivals[i];
      const b = game.rivals[j];
      if (Math.abs(a.distance - b.distance) < 260 && Math.abs(a.offset - b.offset) < 0.3) {
        b.offset = clamp(b.offset + 0.35, -0.85, 0.85);
      }
    }
  }
}

// The player's place, 1 to 4, by total race distance covered.
function racePosition(game) {
  let place = 1;
  for (const rival of game.rivals) {
    if (rival.distance > game.totalDistance) place++;
  }
  return place;
}
