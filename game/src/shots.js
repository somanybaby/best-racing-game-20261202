// shots.js: deterministic screenshot scenes.
// Opening the game with ?shot=start|race|finish|results&seed=N places the field in a
// composed moment and renders it, so the submitted screenshots are real frames of the
// game's own code, reproducible byte for byte from the same seed.

import { CAR, RACE, ROAD } from './config.js';

function seeded(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function applyShot(race, name, seed) {
  const rnd = seeded(seed);
  const lapLen = race.track.length;
  race.state = 'racing';
  race.paused = false;

  if (name === 'start') {
    race.state = 'countdown';
    race.countdown = RACE.countdownSeconds - 1.9; // three lights lit
    race.raceTime = 0;
    race.player.dist = -ROAD.segmentLength * 14;
    race.player.offset = -0.42;
    race.player.speed = 0;
    race.player.lap = 1;
    race.rivals.forEach((r, i) => {
      const row = Math.floor(i / 2);
      r.dist = -ROAD.segmentLength * 14 + (RACE.gridRows - row) * ROAD.segmentLength * 3.2;
      r.offset = i % 2 === 0 ? -0.42 : 0.42;
      r.speed = 0;
    });
    race.position = 8;
    return;
  }

  if (name === 'race') {
    // Lap 2, mid-pack on the fast right sweeper, two rivals in frame ahead.
    race.raceTime = 74.6;
    race.player.lap = 2;
    race.player.lastLap = 38.4;
    race.player.bestLap = 38.4;
    race.player.lapStart = race.raceTime - 31.2;
    const base = lapLen * 1 + lapLen * 0.335;
    race.player.dist = base;
    race.player.offset = 0.25;
    race.player.speed = CAR.maxSpeed * 0.86;
    const gaps = [6400, 3600, 1900, -2800, -5200, -7800, -10800];
    race.rivals.forEach((r, i) => {
      r.dist = base + gaps[i] + rnd() * 200;
      r.offset = [-0.45, 0.4, -0.4, 0.45, -0.5, 0.2, -0.3][i];
      r.speed = CAR.maxSpeed * r.entry.skill * 0.88;
    });
    race.position = 3;
    return;
  }

  if (name === 'finish') {
    // Final metres: player crosses the line first, gantry and chequer band in frame.
    race.raceTime = 116.8;
    race.player.lap = RACE.laps;
    race.player.lastLap = 37.9;
    race.player.bestLap = 37.9;
    race.player.lapStart = race.raceTime - 37.9;
    race.player.dist = lapLen * RACE.laps - ROAD.segmentLength * 7;
    race.player.offset = 0.08;
    race.player.speed = CAR.maxSpeed * 0.93;
    race.flash('FINISH!', 9);
    race.rivals.forEach((r, i) => {
      r.dist = race.player.dist - (1400 + i * 1700 + rnd() * 300);
      r.offset = [-0.42, 0.38, -0.15, 0.5, -0.55, 0.2, -0.35][i];
      r.speed = CAR.maxSpeed * r.entry.skill * 0.9;
    });
    race.position = 1;
    return;
  }

  if (name === 'results') {
    race.state = 'finished';
    race.raceTime = 117.4;
    race.player.lap = RACE.laps + 1;
    race.player.bestLap = 37.9;
    race.player.lastLap = 37.9;
    race.player.finished = true;
    race.player.finishTime = 117.4;
    race.player.dist = lapLen * RACE.laps + ROAD.segmentLength * 30;
    race.player.speed = CAR.maxSpeed * 0.4;
    race.rivals.forEach((r, i) => {
      r.finished = true;
      r.finishTime = 117.4 + 1.8 + i * 2.6 + rnd() * 0.8;
      r.dist = lapLen * RACE.laps + ROAD.segmentLength * (24 - i * 2);
      r.offset = [-0.4, 0.35, -0.2, 0.45, -0.5, 0.15, -0.3][i];
      r.speed = CAR.maxSpeed * 0.35;
    });
    race.position = 1;
  }
}
