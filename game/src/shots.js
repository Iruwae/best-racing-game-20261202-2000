// shots.js — deterministic screenshot states for ?shot=start|play|hairpin|end.
// Each state freezes the race at a fixed moment (fixed seed, fixed numbers)
// so a screenshot is a real render of the game's own code, identical on
// every load. Used by the screenshot run, never by normal play.

function applyShot(game, name) {
  const trackLength = game.track.trackLength;
  const rivals = game.rivals;

  function placeRival(i, gap, offset) {
    const rival = rivals[i];
    rival.distance = game.totalDistance + gap;
    rival.z = ((rival.distance % trackLength) + trackLength) % trackLength;
    rival.offset = offset;
    rival.baseOffset = offset;
    rival.speed = game.speed * 0.98;
    rival.lap = Math.floor(rival.distance / trackLength) + 1;
  }

  if (name === 'start') {
    // lights out: GO! with the checkered line and gantry dead ahead
    // (the line sits 1,600 units ahead so it is inside the camera's view)
    game.position = trackLength - 1600;
    game.playerX = 0;
    game.speed = MAX_SPEED * 0.12;
    game.lap = 1;
    game.raceTime = 0.4;
    game.state = 'racing';
    game.goFlash = 1.4;
    game.totalDistance = game.position;
    placeRival(0, 1700, -0.15);
    placeRival(1, 2000, 0.45);
    placeRival(2, 2900, 0.05);
  } else if (name === 'play') {
    // mid-race on the Coastal S-Bend, lap 2, chasing the blue GT.
    // The blue rival sits left-of-centre, clear of the minimap panel.
    game.position = 130 * SEGMENT_LENGTH;
    game.playerX = 0.3;
    game.speed = MAX_SPEED * 0.8;
    game.lap = 2;
    game.raceTime = 47.32;
    game.state = 'racing';
    game.goFlash = 0;
    game.totalDistance = trackLength + game.position;
    // The blue rival sits mid-distance, high enough on screen to clear
    // the minimap panel at the bottom-left corner.
    placeRival(0, 2200, 0.05);
    placeRival(1, 1600, 0.4);
    placeRival(2, 2700, -0.1);
  } else if (name === 'hairpin') {
    // braking into the Hairpin Turn, lap 2, the field bunched up.
    // Framed at the turn's entry so the whole hairpin bend is ahead.
    game.position = 325 * SEGMENT_LENGTH;
    game.playerX = 0;
    game.speed = MAX_SPEED * 0.62;
    game.lap = 2;
    game.raceTime = 83.1;
    game.state = 'racing';
    game.goFlash = 0;
    game.totalDistance = trackLength + game.position;
    placeRival(0, 1500, -0.2);
    placeRival(1, 1900, -0.4);
    placeRival(2, 2800, 0.1);
  } else if (name === 'end') {
    // final lap, leading, the checkered line dead ahead
    game.position = trackLength - 1600;
    game.playerX = -0.15;
    game.speed = MAX_SPEED * 0.92;
    game.lap = 3;
    game.raceTime = 118.64;
    game.state = 'racing';
    game.goFlash = 0;
    game.totalDistance = 2 * trackLength + game.position;
    placeRival(0, -700, 0.4);
    placeRival(1, -1600, -0.45);
    placeRival(2, -2500, 0.0);
  } else {
    return false;
  }
  game.frozen = true;
  return true;
}
