// race.js: race state and simulation.
// Distances are total world units travelled (laps included), so ranking, lap counting and
// the minimap all read from one number per car. The player is simulated from input; rivals
// follow a simple pace model that brakes for curvature and steers around slower traffic.

import { CAR, FIELD, RACE, ROAD } from './config.js';
import { segmentAt } from './track.js';

export function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return '--:--.-';
  const m = Math.floor(seconds / 60);
  const s = seconds - m * 60;
  return `${m}:${s.toFixed(1).padStart(4, '0')}`;
}

export class Race {
  constructor(track) {
    this.track = track;
    this.reset();
  }

  reset() {
    this.state = 'title'; // title -> countdown -> racing -> finished
    this.countdown = 0;
    this.raceTime = 0;
    this.message = '';
    this.messageUntil = 0;
    this.paused = false;
    const startZ = -ROAD.segmentLength * 14;
    this.player = {
      dist: startZ,
      offset: -0.42,
      speed: 0,
      lap: 1,
      lapStart: 0,
      lastLap: Infinity,
      bestLap: Infinity,
      finished: false,
      finishTime: Infinity,
    };
    // Grid: rivals staggered ahead of the player, two per row, player starts last.
    this.rivals = FIELD.slice(1).map((entry, i) => {
      const row = Math.floor(i / 2);
      const side = i % 2 === 0 ? -0.42 : 0.42;
      return {
        entry,
        dist: startZ + (RACE.gridRows - row) * ROAD.segmentLength * 3.2,
        offset: side,
        speed: 0,
        wobble: (i * 1.7) % (Math.PI * 2),
        finished: false,
        finishTime: Infinity,
      };
    });
    this.position = FIELD.length;
  }

  startCountdown() {
    this.reset();
    this.state = 'countdown';
    this.countdown = RACE.countdownSeconds;
  }

  get playerSegment() {
    return segmentAt(this.track, this.player.dist);
  }

  // Highest |curve| in the next few segments: what the car must brake for.
  curveAhead(dist, segmentsAhead = 14) {
    let worst = 0;
    for (let i = 0; i < segmentsAhead; i++) {
      const seg = segmentAt(this.track, dist + i * ROAD.segmentLength);
      worst = Math.max(worst, Math.abs(seg.curve));
    }
    return worst;
  }

  updatePlayer(dt, input, viewWidth) {
    const p = this.player;
    const speedPercent = p.speed / CAR.maxSpeed;
    const steer = input.steer(viewWidth);
    const seg = this.playerSegment;
    const dx = dt * CAR.steerRate * (0.35 + 0.65 * speedPercent);
    p.offset += steer * dx;
    // Curves throw the car outward; counter-steer or scrub speed on the grass.
    p.offset -= seg.curve * speedPercent * CAR.centrifugal * dt * 2.1;

    if (this.state === 'countdown') {
      p.speed = 0;
      return;
    }
    if (input.up) p.speed += CAR.accel * dt;
    else if (input.down) p.speed += CAR.braking * dt;
    else p.speed += CAR.decel * dt;

    const offRoad = Math.abs(p.offset) > 1;
    if (offRoad && p.speed > CAR.offRoadLimit) p.speed += CAR.offRoadDecel * dt;
    p.speed = Math.max(0, Math.min(CAR.maxSpeed, p.speed));
    p.offset = Math.max(-2.4, Math.min(2.4, p.offset));

    // Rival contact: match speed and get nudged sideways, never pass through.
    for (const r of this.rivals) {
      const gap = r.dist - p.dist;
      if (Math.abs(gap) < ROAD.segmentLength * CAR.lengthSegments && Math.abs(r.offset - p.offset) < CAR.width) {
        if (gap > 0) p.speed = Math.min(p.speed, r.speed * 0.985 + 60);
        p.offset += (p.offset < r.offset ? -1 : 1) * dt * 1.4;
      }
    }

    const before = p.dist;
    p.dist += p.speed * dt;
    this.checkLap(before, p.dist);
  }

  checkLap(before, after) {
    const p = this.player;
    if (this.state !== 'racing') return;
    // A lap completes when total distance passes the next whole-lap threshold; the
    // negative grid offset therefore never counts as a lap.
    if (after < this.track.length * p.lap) return;
    const lapTime = this.raceTime - p.lapStart;
    if (lapTime > 5) {
      p.lastLap = lapTime;
      p.bestLap = Math.min(p.bestLap, lapTime);
    }
    p.lapStart = this.raceTime;
    p.lap += 1;
    if (p.lap === RACE.laps) this.flash('FINAL LAP', 2.2);
    if (p.lap > RACE.laps) {
      p.finished = true;
      p.finishTime = this.raceTime;
      this.state = 'finished';
      this.flash('FINISH!', 3.2);
    }
  }

  flash(text, seconds) {
    this.message = text;
    this.messageUntil = this.raceTime + seconds;
  }

  updateRival(r, dt) {
    if (this.state === 'countdown') {
      r.speed = 0;
      return;
    }
    const skill = r.entry.skill;
    const curve = this.curveAhead(r.dist, 16);
    // Pace: full speed on straights, easing off as the road tightens.
    let target = CAR.maxSpeed * skill * (1 - Math.min(0.52, curve * 0.085));
    // Mild rubber-banding keeps the pack honest without making it unfair.
    const gapToPlayer = r.dist - this.player.dist;
    if (gapToPlayer > this.track.length * 0.22) target *= 0.965;
    if (gapToPlayer < -this.track.length * 0.22) target *= 1.02;
    // Traffic: do not drive through the car ahead.
    let laneTarget = Math.max(-0.62, Math.min(0.62, -segmentAt(this.track, r.dist + ROAD.segmentLength * 6).curve * 0.09));
    for (const other of this.rivals) {
      if (other === r) continue;
      const gap = other.dist - r.dist;
      if (gap > 0 && gap < ROAD.segmentLength * 3 && Math.abs(other.offset - r.offset) < 0.42) {
        target = Math.min(target, other.speed + 120);
        laneTarget = other.offset + (r.offset <= other.offset ? -0.55 : 0.55);
      }
    }
    const pGap = this.player.dist - r.dist;
    if (pGap > 0 && pGap < ROAD.segmentLength * 3 && Math.abs(this.player.offset - r.offset) < 0.42) {
      target = Math.min(target, this.player.speed + 120);
      laneTarget = this.player.offset + (r.offset <= this.player.offset ? -0.55 : 0.55);
    }
    r.wobble += dt * 0.7;
    laneTarget += Math.sin(r.wobble) * 0.06;
    r.offset += Math.max(-dt * 0.9, Math.min(dt * 0.9, laneTarget - r.offset));
    r.offset = Math.max(-0.85, Math.min(0.85, r.offset));
    const accel = target > r.speed ? CAR.accel * 0.92 : CAR.braking * 0.8;
    r.speed = Math.max(0, Math.min(CAR.maxSpeed, r.speed + accel * dt));
    r.dist += r.speed * dt;
    if (!r.finished && r.dist >= this.track.length * RACE.laps) {
      r.finished = true;
      r.finishTime = this.raceTime;
    }
  }

  standings() {
    const rows = [
      { entry: FIELD[0], dist: this.player.dist, finished: this.player.finished, finishTime: this.player.finishTime, isPlayer: true },
      ...this.rivals.map((r) => ({ entry: r.entry, dist: r.dist, finished: r.finished, finishTime: r.finishTime, isPlayer: false })),
    ];
    rows.sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished !== b.finished) return a.finished ? -1 : 1;
      return b.dist - a.dist;
    });
    return rows;
  }

  update(dt, input, viewWidth) {
    if (this.paused) return;
    if (this.state === 'countdown') {
      this.countdown -= dt;
      this.updatePlayer(dt, input, viewWidth);
      for (const r of this.rivals) this.updateRival(r, dt);
      if (this.countdown <= 0) {
        this.state = 'racing';
        this.player.lapStart = 0;
        this.flash('GO!', 1.1);
      }
      return;
    }
    if (this.state !== 'racing' && this.state !== 'finished') return;
    this.raceTime += dt;
    this.updatePlayer(dt, input, viewWidth);
    for (const r of this.rivals) this.updateRival(r, dt);
    this.position = this.standings().findIndex((row) => row.isPlayer) + 1;
  }

  get speedKmh() {
    return Math.round((this.player.speed / CAR.maxSpeed) * 318);
  }

  get lapDisplay() {
    return Math.min(this.player.lap, RACE.laps);
  }
}
