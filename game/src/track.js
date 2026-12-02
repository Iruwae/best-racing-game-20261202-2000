// track.js — Sunset Ridge circuit: segments, curves, hills and named sections.
// The track is a loop of short segments. Each segment knows its curve and its
// height; the renderer projects them one by one, back to front.

const SEGMENT_LENGTH = 200;
const RUMBLE_LENGTH = 3;
const LANES = 3;
const ROAD_WIDTH = 2200;
const CAMERA_HEIGHT = 1050;
const CAMERA_DEPTH = 0.84;
const DRAW_DISTANCE = 180;
const FOG_DENSITY = 4;
const TOTAL_LAPS = 3;

const MAX_SPEED = SEGMENT_LENGTH * 60;
const ACCEL = MAX_SPEED / 5;
const BRAKING = -MAX_SPEED;
const DECEL = -MAX_SPEED / 5;
const OFFROAD_DECEL = -MAX_SPEED / 1.4;
const OFFROAD_LIMIT = MAX_SPEED / 4;
const CENTRIFUGAL = 0.32;

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function interpolate(a, b, percent) {
  return a + (b - a) * percent;
}

function easeIn(start, end, percent) {
  return start + (end - start) * percent * percent;
}

function easeInOut(start, end, percent) {
  return start + (end - start) * ((-Math.cos(percent * Math.PI) / 2) + 0.5);
}

function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

function percentRemaining(n, total) {
  return (n % total) / total;
}

// Deterministic pseudo-random generator (seeded) so screenshot states render
// the same frame every time they load.
function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lastTrackY(segments) {
  return segments.length === 0 ? 0 : segments[segments.length - 1].p2.world.y;
}

function addTrackSegment(segments, curve, y) {
  const n = segments.length;
  segments.push({
    index: n,
    curve: curve,
    p1: { world: { x: 0, y: lastTrackY(segments), z: n * SEGMENT_LENGTH }, camera: { x: 0, y: 0, z: 0 }, screen: { x: 0, y: 0, w: 0, scale: 0 } },
    p2: { world: { x: 0, y: y, z: (n + 1) * SEGMENT_LENGTH }, camera: { x: 0, y: 0, z: 0 }, screen: { x: 0, y: 0, w: 0, scale: 0 } },
    color: Math.floor(n / RUMBLE_LENGTH) % 2 === 0 ? 'light' : 'dark',
    fog: 0,
    clip: 0,
    looped: false,
    projectedFrame: -1
  });
}

function addTrackSection(segments, enter, hold, leave, curve, hill) {
  const startY = lastTrackY(segments);
  const endY = startY + hill * SEGMENT_LENGTH;
  let n;
  for (n = 0; n < enter; n++) {
    addTrackSegment(segments, easeIn(0, curve, n / enter), easeInOut(startY, endY, n / enter));
  }
  for (n = 0; n < hold; n++) {
    addTrackSegment(segments, curve, endY);
  }
  for (n = 0; n < leave; n++) {
    addTrackSegment(segments, easeInOut(curve, 0, n / leave), easeInOut(endY, startY, n / leave));
  }
}

// The circuit, in driving order. Hill values are in segment-lengths of rise
// (hill 20 climbs 4,000 world units over its section) and sum to zero so
// the loop closes flat at the start line.
const SECTION_DEFS = [
  { name: 'Sunset Straight', enter: 20, hold: 40, leave: 20, curve: 0, hill: 0 },
  { name: 'Coastal S-Bend', enter: 25, hold: 25, leave: 25, curve: 2, hill: 0 },
  { name: 'Coastal S-Bend', enter: 25, hold: 25, leave: 25, curve: -2, hill: 0 },
  { name: 'Ridge Climb', enter: 30, hold: 30, leave: 30, curve: 1, hill: 20 },
  { name: 'Hairpin Turn', enter: 20, hold: 20, leave: 20, curve: 4, hill: -5 },
  { name: 'Valley Dip', enter: 25, hold: 25, leave: 25, curve: -3, hill: -15 },
  { name: 'Sunset Straight', enter: 15, hold: 25, leave: 15, curve: 0, hill: 0 }
];

function buildTrack() {
  const segments = [];
  const sections = [];
  for (const def of SECTION_DEFS) {
    const start = segments.length;
    addTrackSection(segments, def.enter, def.hold, def.leave, def.curve, def.hill);
    sections.push({ name: def.name, start: start, end: segments.length - 1 });
  }
  return { segments: segments, sections: sections, trackLength: segments.length * SEGMENT_LENGTH };
}

function findSegment(segments, z) {
  return segments[Math.floor(z / SEGMENT_LENGTH) % segments.length];
}

function sectionNameAt(track, segmentIndex) {
  for (const section of track.sections) {
    if (segmentIndex >= section.start && segmentIndex <= section.end) return section.name;
  }
  return track.sections[0].name;
}
