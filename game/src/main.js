// main.js: boots APEX GP and runs the frame loop.
// States: title (attract drive behind the menu) -> countdown -> racing -> finished/results.
// A ?shot= query switches to a deterministic screenshot scene instead of live play.

import { FIELD, ROAD, VIEW } from './config.js';
import { Input } from './input.js';
import { Race } from './race.js';
import { Renderer } from './render.js';
import { applyShot } from './shots.js';
import { buildSprites } from './sprites.js';
import { buildTrack, segmentAt } from './track.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const track = buildTrack();
const sprites = buildSprites(FIELD);
const race = new Race(track);
const renderer = new Renderer(ctx, track, sprites);
const input = new Input(canvas);

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const shotSeed = Number(params.get('seed') || 1);
const shotMode = ['start', 'race', 'finish', 'results'].includes(shotName);
if (shotMode) applyShot(race, shotName, shotSeed);

// Attract mode: on the title screen the camera tours the circuit on its own.
function attractDrive(dt) {
  race.player.speed = 5200;
  race.player.dist += race.player.speed * dt;
  const seg = segmentAt(track, race.player.dist + ROAD.segmentLength * 4);
  race.player.offset += (-seg.curve * 0.09 - race.player.offset) * dt * 1.6;
  race.rivals.forEach((r, i) => {
    r.speed = 5200 * r.entry.skill;
    r.dist += r.speed * dt;
    r.offset = Math.sin(race.player.dist * 0.00004 + i * 1.9) * 0.4;
  });
}

let last = performance.now();
let shotFrames = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const pressed = input.consume();

  if (shotMode) {
    // A few warm-up frames settle sprite scales, then hold the composed frame.
    if (shotFrames < 3) {
      renderer.renderWorld(race, 0.016);
      renderer.drawHud(race, input);
      if (shotName === 'results') renderer.drawResults(race);
      shotFrames++;
    }
    requestAnimationFrame(frame);
    return;
  }

  if (race.state === 'title') {
    attractDrive(dt);
    renderer.renderWorld(race, dt);
    renderer.drawTitle(race);
    if (pressed.start) race.startCountdown();
  } else {
    if (pressed.pause) race.paused = !race.paused;
    if (pressed.restart) race.startCountdown();
    if (race.state === 'finished' && pressed.start) race.startCountdown();
    race.update(dt, input, VIEW.width);
    renderer.renderWorld(race, dt);
    renderer.drawHud(race, input);
    if (race.state === 'finished') renderer.drawResults(race);
    if (race.paused) {
      ctx.fillStyle = 'rgba(8,10,28,0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PAUSED', VIEW.width / 2, VIEW.height / 2);
    }
  }
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
