// track.js: builds the Sunset Ring circuit.
// The circuit is a closed Catmull-Rom spline through hand-placed control points, so the
// pseudo-3D road and the minimap always describe the same loop. Each spline sample becomes
// one road segment with a curve (heading change) and an elevation (periodic profile).

import { ROAD } from './config.js';

// Control points of the Sunset Ring: a modulated ellipse with one pinched hairpin, sampled
// by angle so the loop can never cross itself. The start/finish sits at angle 0 (the long
// eastern straight); the hairpin pinch is at angle ~2.25 rad on the western side.
function controlPoints() {
  const pts = [];
  const count = 22;
  for (let k = 0; k < count; k++) {
    const th = (k / count) * Math.PI * 2;
    let r = 1 + 0.2 * Math.cos(2 * th + 0.5) + 0.11 * Math.cos(4 * th + 1.2) + 0.06 * Math.sin(3 * th);
    const pinch = Math.exp(-Math.pow((th - 2.25) / 0.34, 2));
    r *= 1 - 0.34 * pinch;
    pts.push([Math.cos(th) * r * 560, Math.sin(th) * r * 410]);
  }
  return pts;
}

const CONTROL_POINTS = controlPoints();

const SEGMENTS_PER_LAP = 1080;

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

// Dense spline samples, then resampled evenly by arc length.
function splineSamples() {
  const pts = CONTROL_POINTS;
  const n = pts.length;
  const dense = [];
  const perSpan = 60;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    for (let j = 0; j < perSpan; j++) dense.push(catmullRom(p0, p1, p2, p3, j / perSpan));
  }
  const lengths = [0];
  for (let i = 1; i <= dense.length; i++) {
    const a = dense[i - 1];
    const b = dense[i % dense.length];
    lengths.push(lengths[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = lengths[lengths.length - 1];
  const samples = [];
  let cursor = 0;
  for (let s = 0; s < SEGMENTS_PER_LAP; s++) {
    const target = (s / SEGMENTS_PER_LAP) * total;
    while (cursor < lengths.length - 2 && lengths[cursor + 1] < target) cursor++;
    const span = lengths[cursor + 1] - lengths[cursor] || 1;
    const f = (target - lengths[cursor]) / span;
    const a = dense[cursor % dense.length];
    const b = dense[(cursor + 1) % dense.length];
    samples.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
  }
  return samples;
}

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

// Periodic elevation profile: climbs to the hairpin, drops through the S-curves.
function elevationAt(t) {
  return (
    620 * Math.sin(t * Math.PI * 2 * 2 + 0.4) +
    380 * Math.sin(t * Math.PI * 2 * 3 + 1.7) +
    150 * Math.sin(t * Math.PI * 2 * 5 + 3.1)
  );
}

const CURVE_GAIN = 315;
const CURVE_MAX = 8;

export function buildTrack() {
  const samples = splineSamples();
  const n = samples.length;
  const headings = [];
  for (let i = 0; i < n; i++) {
    const a = samples[i];
    const b = samples[(i + 1) % n];
    headings.push(Math.atan2(b[0] - a[0], b[1] - a[1]));
  }
  const segments = [];
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const dHeading = wrapAngle(headings[i] - headings[(i - 1 + n) % n]);
    const curve = Math.max(-CURVE_MAX, Math.min(CURVE_MAX, dHeading * CURVE_GAIN));
    segments.push({
      index: i,
      curve,
      sprites: [],
      cars: [],
      p1: { world: { x: 0, y: elevationAt(t), z: i * ROAD.segmentLength }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: elevationAt(((i + 1) % n) / n), z: (i + 1) * ROAD.segmentLength }, camera: {}, screen: {} },
      colorBand: Math.floor(i / ROAD.rumbleLength) % 2,
    });
  }
  decorate(segments);
  return {
    segments,
    length: n * ROAD.segmentLength,
    minimap: samples,
  };
}

// Roadside decoration: start gantry and grandstands on the main straight, braking boards
// before the tight corners, billboards and trees elsewhere. Offsets are in road half-widths;
// negative is left of the road, positive is right. Sprites never sit on the tarmac itself.
function decorate(segments) {
  const n = segments.length;
  const put = (index, sprite, offset) => {
    segments[((index % n) + n) % n].sprites.push({ sprite, offset });
  };

  // Start/finish: gantry over segment 0, grandstands and pit wall along the straight.
  put(0, 'gantry', 0);
  for (let i = -14; i < 16; i++) {
    if (i % 3 === 0) put(i, 'grandstand', -2.6);
    if (i % 4 === 0) put(i, 'pitwall', 1.55);
    if (i % 2 === 0) put(i, 'tires', -1.5);
  }

  // Braking boards where the road tightens: scan for strong curve onsets.
  for (let i = 8; i < n; i++) {
    const ahead = Math.abs(segments[i].curve);
    const before = Math.abs(segments[i - 8].curve);
    if (ahead > 4.2 && before < 2.2) {
      put(i - 7, 'board150', 1.7);
      put(i - 4, 'board100', 1.7);
      put(i - 1, 'board50', 1.7);
    }
  }

  // Billboards on corner exits, trees and rocks along the rest, deterministic by index.
  const billboards = ['billboardApex', 'billboardTurbo', 'billboardNitro', 'billboardSpeedway'];
  for (let i = 20; i < n; i += 9) {
    const side = i % 18 < 9 ? -1 : 1;
    if (i % 45 < 9) put(i, billboards[(i / 9 | 0) % billboards.length], side * 2.4);
    else if (i % 27 < 9) put(i, 'tires', side * 1.6);
    else put(i, i % 2 ? 'pine' : 'oak', side * (2.2 + (i % 5) * 0.35));
  }
  for (let i = 5; i < n; i += 13) {
    put(i, 'cone', (i % 26 < 13 ? -1 : 1) * 1.35);
  }
}

export function segmentAt(track, z) {
  const n = track.segments.length;
  const idx = Math.floor(z / ROAD.segmentLength) % n;
  return track.segments[idx < 0 ? idx + n : idx];
}
