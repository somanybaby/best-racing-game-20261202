// render.js: draws the world. Sky and mountains parallax behind a projected segment road;
// cars and roadside sprites are depth-sorted onto it; the HUD (lap, position, speed, minimap,
// messages) and the title/results screens sit on top, clear of the racing line.

import { CAR, GAME_TITLE, PALETTE, RACE, ROAD, TRACK_NAME, VIEW } from './config.js';
import { formatTime } from './race.js';
import { segmentAt } from './track.js';

const W = VIEW.width;
const H = VIEW.height;

function project(p, cameraX, cameraY, cameraZ) {
  p.camera.x = p.world.x - cameraX;
  p.camera.y = p.world.y - cameraY;
  p.camera.z = p.world.z - cameraZ;
  p.screen.scale = ROAD.cameraDepth / Math.max(1, p.camera.z);
  p.screen.x = Math.round(W / 2 + (p.screen.scale * p.camera.x * W) / 2);
  p.screen.y = Math.round(H / 2 - (p.screen.scale * p.camera.y * H) / 2);
  p.screen.w = Math.round((p.screen.scale * ROAD.roadWidth * W) / 2);
}

function polygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

function fogAlpha(distanceRatio) {
  return 1 - Math.exp(-ROAD.fogDensity * distanceRatio * distanceRatio);
}

export class Renderer {
  constructor(ctx, track, sprites) {
    this.ctx = ctx;
    this.track = track;
    this.sprites = sprites;
    this.skyOffset = 0;
    this.hillOffset = 0;
    this.time = 0;
  }

  drawSky(curveShift) {
    const ctx = this.ctx;
    const grad = ctx.createLinearGradient(0, 0, 0, H * 0.62);
    grad.addColorStop(0, PALETTE.skyTop);
    grad.addColorStop(0.45, PALETTE.skyMid);
    grad.addColorStop(0.78, PALETTE.skyLow);
    grad.addColorStop(1, PALETTE.skyHorizon);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // sun with a soft halo, low over the horizon
    const sunX = W * 0.72 - curveShift * 0.4;
    const sunY = H * 0.4;
    const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 190);
    halo.addColorStop(0, 'rgba(255,215,110,0.85)');
    halo.addColorStop(1, 'rgba(255,150,60,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
    ctx.fill();
    // clouds drifting slowly
    ctx.fillStyle = 'rgba(255,220,200,0.5)';
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 263 + this.time * 6 - curveShift * 0.8) % (W + 300)) - 150;
      const cy = 40 + (i % 3) * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 74, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 44, cy + 6, 52, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    this.drawMountains(PALETTE.mountainFar, H * 0.52, 90, this.skyOffset);
    this.drawMountains(PALETTE.mountainNear, H * 0.58, 130, this.hillOffset);
  }

  drawMountains(color, baseY, amp, offset) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY + amp);
    const step = 64;
    for (let x = 0; x <= W + step; x += step) {
      const wx = x + offset;
      const y = baseY - Math.abs(Math.sin(wx * 0.011)) * amp - Math.sin(wx * 0.004) * amp * 0.4;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, baseY + amp);
    ctx.closePath();
    ctx.fill();
  }

  renderSegment(seg) {
    const ctx = this.ctx;
    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;
    const band = seg.colorBand;
    ctx.fillStyle = band ? PALETTE.grassLight : PALETTE.grassDark;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    const r1 = p1.w / 6;
    const r2 = p2.w / 6;
    const rumble = band ? PALETTE.rumbleLight : PALETTE.rumbleDark;
    polygon(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
    polygon(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);
    polygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, band ? PALETTE.roadLight : PALETTE.roadDark);
    // start/finish chequer band across segment 0
    if (seg.index === 0) this.drawFinishBand(p1, p2);
    if (band) {
      const lw1 = Math.max(1, p1.w / 48);
      const lw2 = Math.max(1, p2.w / 48);
      for (const laneX of [-1 / 3, 1 / 3]) {
        polygon(
          ctx,
          p1.x + p1.w * laneX - lw1, p1.y, p1.x + p1.w * laneX + lw1, p1.y,
          p2.x + p2.w * laneX + lw2, p2.y, p2.x + p2.w * laneX - lw2, p2.y,
          PALETTE.lane,
        );
      }
    }
  }

  drawFinishBand(p1, p2) {
    const ctx = this.ctx;
    const cols = 12;
    for (let i = 0; i < cols; i++) {
      const f1 = -1 + (i / cols) * 2;
      const f2 = -1 + ((i + 1) / cols) * 2;
      const midY1 = (p1.y + p2.y) / 2;
      ctx.fillStyle = i % 2 ? '#14161c' : '#ffffff';
      polygon(ctx, p1.x + p1.w * f1, p1.y, p1.x + p1.w * f2, p1.y, p1.x + p1.w * f2, midY1, p1.x + p1.w * f1, midY1, ctx.fillStyle);
      ctx.fillStyle = i % 2 ? '#ffffff' : '#14161c';
      polygon(ctx, p1.x + p1.w * f1, midY1, p1.x + p1.w * f2, midY1, p2.x + p2.w * f2, p2.y, p2.x + p2.w * f1, p2.y, ctx.fillStyle);
    }
  }

  drawSprite(img, screenX, screenY, scale, clipY, offsetX = 0) {
    const ctx = this.ctx;
    const destW = img.width * scale * (W / 2) * (ROAD.roadWidth / 900);
    const destH = img.height * scale * (W / 2) * (ROAD.roadWidth / 900);
    const destX = screenX + (scale * offsetX * ROAD.roadWidth * W) / 2 - destW / 2;
    const destY = screenY - destH;
    const clipH = clipY ? Math.max(0, destY + destH - clipY) : 0;
    if (clipH >= destH) return;
    const srcH = img.height * (1 - clipH / destH);
    ctx.drawImage(img, 0, 0, img.width, srcH, destX, destY, destW, destH - clipH);
  }

  // The gantry spans the full road width plus its pillars, so it is sized from the
  // segment's projected road width rather than the generic sprite scale.
  drawGantry(img, seg) {
    const ctx = this.ctx;
    const destW = seg.p1.screen.w * 2 * 1.18;
    const destH = destW * (img.height / img.width);
    const destX = seg.p1.screen.x - destW / 2;
    const destY = seg.p1.screen.y - destH;
    const clipH = seg.clip ? Math.max(0, destY + destH - seg.clip) : 0;
    if (clipH >= destH) return;
    const srcH = img.height * (1 - clipH / destH);
    ctx.drawImage(img, 0, 0, img.width, srcH, destX, destY, destW, destH - clipH);
  }

  renderWorld(race, dt) {
    const ctx = this.ctx;
    const track = this.track;
    const player = race.player;
    // Rendering works in lap-local coordinates: wrap total distance into [0, track.length).
    const position = ((player.dist % track.length) + track.length) % track.length;
    const playerZ = ROAD.cameraHeight * ROAD.cameraDepth;
    const baseSegment = segmentAt(track, position);
    const basePercent = (position % ROAD.segmentLength) / ROAD.segmentLength;
    const playerSegment = segmentAt(track, position + playerZ);
    const playerPercent = ((position + playerZ) % ROAD.segmentLength) / ROAD.segmentLength;
    const playerY = playerSegment.p1.world.y + (playerSegment.p2.world.y - playerSegment.p1.world.y) * playerPercent;

    this.time += dt;
    this.skyOffset += playerSegment.curve * (player.speed / CAR.maxSpeed) * dt * 14;
    this.hillOffset += playerSegment.curve * (player.speed / CAR.maxSpeed) * dt * 30;
    this.drawSky(this.hillOffset);

    let maxY = H;
    let x = 0;
    let dx = -(baseSegment.curve * basePercent);
    const n = track.segments.length;
    for (let i = 0; i < ROAD.drawDistance; i++) {
      const seg = track.segments[(baseSegment.index + i) % n];
      seg.looped = seg.index < baseSegment.index;
      seg.fog = fogAlpha(i / ROAD.drawDistance);
      seg.clip = maxY;
      const camZ = position - (seg.looped ? track.length : 0);
      project(seg.p1, player.offset * ROAD.roadWidth - x, playerY + ROAD.cameraHeight, camZ);
      project(seg.p2, player.offset * ROAD.roadWidth - x - dx, playerY + ROAD.cameraHeight, camZ);
      x += dx;
      dx += seg.curve;
      if (seg.p1.camera.z <= ROAD.cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxY) continue;
      this.renderSegment(seg);
      maxY = seg.p1.screen.y;
    }

    // Sprites and cars, far to near so nearer art paints over farther art.
    for (let i = ROAD.drawDistance - 1; i > 0; i--) {
      const seg = track.segments[(baseSegment.index + i) % n];
      for (const s of seg.sprites) {
        const img = this.sprites[s.sprite];
        if (!img) continue;
        if (s.sprite === 'gantry') this.drawGantry(img, seg);
        else this.drawSprite(img, seg.p1.screen.x, seg.p1.screen.y, seg.p1.screen.scale, seg.clip, s.offset);
      }
      for (const rival of race.rivals) {
        if (segmentAt(track, rival.dist) !== seg) continue;
        const img = this.sprites.cars[race.rivals.indexOf(rival) + 1];
        const scale = seg.p1.screen.scale * (1 - ((rival.dist % ROAD.segmentLength) / ROAD.segmentLength) * 0.12);
        this.drawSprite(img, seg.p1.screen.x, seg.p1.screen.y, scale, seg.clip, rival.offset);
      }
      if (seg.fog > 0.02) {
        ctx.globalAlpha = seg.fog * 0.55;
        ctx.fillStyle = PALETTE.fog;
        ctx.fillRect(0, seg.p2.screen.y, W, seg.p1.screen.y - seg.p2.screen.y);
        ctx.globalAlpha = 1;
      }
    }
    this.drawPlayerCar(race, playerSegment, playerPercent, dt);
  }

  drawPlayerCar(race, playerSegment, playerPercent, dt) {
    const ctx = this.ctx;
    const img = this.sprites.cars[0];
    const scale = ROAD.cameraDepth / (ROAD.cameraHeight * ROAD.cameraDepth);
    const destW = img.width * scale * (W / 2) * (ROAD.roadWidth / 900) * 1.06;
    const destH = img.height * scale * (W / 2) * (ROAD.roadWidth / 900) * 1.06;
    const bounce = Math.sin(this.time * 31) * (race.player.speed / CAR.maxSpeed) * 1.6;
    const offRoad = Math.abs(race.player.offset) > 1;
    const shake = offRoad ? Math.sin(this.time * 61) * 3.2 : 0;
    const destX = W / 2 - destW / 2 + shake;
    const destY = H - destH + bounce - 6;
    // shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(W / 2, H - 12, destW * 0.46, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.drawImage(img, destX, destY, destW, destH);
    // exhaust glow at full throttle
    if (race.player.speed > CAR.maxSpeed * 0.82) {
      ctx.fillStyle = 'rgba(255,140,40,0.8)';
      ctx.beginPath();
      ctx.ellipse(destX + destW * 0.38, destY + destH * 0.94, 9, 5, 0, 0, Math.PI * 2);
      ctx.ellipse(destX + destW * 0.62, destY + destH * 0.94, 9, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  panel(x, y, w, h) {
    const ctx = this.ctx;
    ctx.fillStyle = PALETTE.hudPanel;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.strokeStyle = PALETTE.hudEdge;
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  drawMinimap(race, x, y, size) {
    const ctx = this.ctx;
    this.panel(x - 10, y - 10, size + 20, size + 20);
    const pts = this.track.minimap;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const [px, py] of pts) {
      minX = Math.min(minX, px); maxX = Math.max(maxX, px);
      minY = Math.min(minY, py); maxY = Math.max(maxY, py);
    }
    const sx = size / (maxX - minX);
    const sy = size / (maxY - minY);
    const s = Math.min(sx, sy);
    const map = ([px, py]) => [x + (px - minX) * s, y + size - (py - minY) * s];
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    pts.forEach((p, i) => {
      const [mx, my] = map(p);
      if (i === 0) ctx.moveTo(mx, my); else ctx.lineTo(mx, my);
    });
    ctx.closePath();
    ctx.stroke();
    ctx.strokeStyle = '#23283b';
    ctx.lineWidth = 2;
    ctx.stroke();
    // start/finish tick
    const [fx, fy] = map(pts[0]);
    ctx.fillStyle = '#ffb347';
    ctx.fillRect(fx - 5, fy - 2, 10, 4);
    const dot = (dist, color, r) => {
      const idx = ((Math.floor(dist / ROAD.segmentLength) % pts.length) + pts.length) % pts.length;
      const [mx, my] = map(pts[idx]);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#14161c';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    };
    for (const r of race.rivals) dot(r.dist, r.entry.body, 4.5);
    dot(race.player.dist, '#ffffff', 6);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(TRACK_NAME, x, y + size + 2);
  }

  drawHud(race, input) {
    const ctx = this.ctx;
    // left: lap + position
    this.panel(16, 14, 212, 92);
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('LAP', 32, 40);
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(`${race.lapDisplay}/${RACE.laps}`, 32, 76);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('POS', 140, 40);
    ctx.fillStyle = PALETTE.hudTeal;
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.fillText(`${race.position}/${RACE.rivals + 1}`, 140, 76);
    // centre: race clock + laps
    this.panel(W / 2 - 130, 14, 260, 92);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText(formatTime(race.raceTime), W / 2, 50);
    ctx.font = '600 15px system-ui, sans-serif';
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.fillText(`LAST ${formatTime(race.player.lastLap)}   BEST ${formatTime(race.player.bestLap)}`, W / 2, 78);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 13px system-ui, sans-serif';
    ctx.fillText(GAME_TITLE, W / 2, 98);
    // right: speed readout
    this.panel(W - 228, 14, 212, 92);
    ctx.textAlign = 'right';
    ctx.fillStyle = PALETTE.hudText;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(String(race.speedKmh), W - 92, 64);
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = '700 16px system-ui, sans-serif';
    ctx.fillText('km/h', W - 30, 64);
    const frac = race.player.speed / CAR.maxSpeed;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(W - 212, 80, 180, 10);
    ctx.fillStyle = frac > 0.85 ? '#ff2e4d' : PALETTE.hudTeal;
    ctx.fillRect(W - 212, 80, 180 * frac, 10);
    // minimap bottom-left, clear of the road centre and the mouse pedals
    this.drawMinimap(race, 26, H - 302, 150);
    // centre message
    if (race.raceTime < race.messageUntil || race.state === 'countdown') {
      const text = race.state === 'countdown' ? '' : race.message;
      if (text) {
        ctx.textAlign = 'center';
        ctx.font = '900 64px system-ui, sans-serif';
        ctx.lineWidth = 10;
        ctx.strokeStyle = 'rgba(10,14,34,0.85)';
        ctx.strokeText(text, W / 2, H * 0.34);
        ctx.fillStyle = text === 'GO!' ? '#2ee6c8' : '#ffb347';
        ctx.fillText(text, W / 2, H * 0.34);
      }
    }
    if (race.state === 'countdown') this.drawStartLights(race);
    this.drawMouseButtons(input);
  }

  drawStartLights(race) {
    const ctx = this.ctx;
    const lit = Math.min(5, Math.max(0, Math.ceil((RACE.countdownSeconds - race.countdown) / 0.6)));
    this.panel(W / 2 - 130, 128, 260, 62);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = i < lit ? '#ff2e4d' : 'rgba(255,255,255,0.16)';
      ctx.beginPath();
      ctx.arc(W / 2 - 88 + i * 44, 159, 16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText('GET READY', W / 2, 214);
  }

  drawMouseButtons(input) {
    const ctx = this.ctx;
    const defs = [
      { x: 24, y: H - 84, w: 64, h: 64, key: 'left', label: '◀' },
      { x: 100, y: H - 84, w: 64, h: 64, key: 'right', label: '▶' },
      { x: W - 172, y: H - 84, w: 64, h: 64, key: 'down', label: '▼' },
      { x: W - 88, y: H - 84, w: 64, h: 64, key: 'up', label: '▲' },
    ];
    input.buttons = defs;
    for (const b of defs) {
      ctx.fillStyle = input[b.key] ? 'rgba(255,179,71,0.75)' : 'rgba(10,14,34,0.5)';
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 12);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 26px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(b.label, b.x + b.w / 2, b.y + 42);
    }
  }

  drawTitle(race) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 10, 28, 0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.font = '900 110px system-ui, sans-serif';
    ctx.lineWidth = 14;
    ctx.strokeStyle = 'rgba(10,14,34,0.9)';
    ctx.strokeText(GAME_TITLE, W / 2, 210);
    const grad = ctx.createLinearGradient(0, 120, 0, 220);
    grad.addColorStop(0, '#ffe9b0');
    grad.addColorStop(0.55, '#ffb347');
    grad.addColorStop(1, '#e8643c');
    ctx.fillStyle = grad;
    ctx.fillText(GAME_TITLE, W / 2, 210);
    ctx.fillStyle = '#ffffff';
    ctx.font = '700 26px system-ui, sans-serif';
    ctx.fillText(`${TRACK_NAME} · ${RACE.laps} LAPS · ${RACE.rivals + 1} CARS`, W / 2, 262);
    this.panel(W / 2 - 340, 300, 680, 196);
    ctx.font = '600 21px system-ui, sans-serif';
    ctx.fillStyle = '#ffffff';
    const lines = [
      'Out-brake seven rivals over three laps of the Sunset Ring.',
      'Watch the braking boards, mind the grass, use the minimap.',
      '',
      'STEER  ← →  or  A D        GAS  ↑ / W      BRAKE  ↓ / S',
      'Mouse: hold and move to steer, or tap the pedals.',
      'P pause · R restart',
    ];
    lines.forEach((line, i) => ctx.fillText(line, W / 2, 344 + i * 30));
    const pulse = 0.65 + 0.35 * Math.sin(this.time * 4);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = PALETTE.hudTeal;
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO RACE', W / 2, 566);
    ctx.globalAlpha = 1;
  }

  drawResults(race) {
    const ctx = this.ctx;
    ctx.fillStyle = 'rgba(8, 10, 28, 0.62)';
    ctx.fillRect(0, 0, W, H);
    const rows = race.standings();
    const playerRow = rows.findIndex((r) => r.isPlayer);
    this.panel(W / 2 - 320, 84, 640, 520);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudAccent;
    ctx.font = '900 44px system-ui, sans-serif';
    ctx.fillText(playerRow === 0 ? '🏆 VICTORY!' : `FINISHED P${playerRow + 1}`, W / 2, 148);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 19px system-ui, sans-serif';
    ctx.fillText(`${TRACK_NAME} · ${RACE.laps} LAPS · BEST LAP ${formatTime(race.player.bestLap)}`, W / 2, 180);
    rows.forEach((row, i) => {
      const y = 224 + i * 42;
      if (row.isPlayer) {
        ctx.fillStyle = 'rgba(46,230,200,0.18)';
        ctx.fillRect(W / 2 - 290, y - 28, 580, 38);
      }
      ctx.textAlign = 'left';
      ctx.fillStyle = i === 0 ? '#ffd21a' : '#ffffff';
      ctx.font = '900 24px system-ui, sans-serif';
      ctx.fillText(`P${i + 1}`, W / 2 - 270, y);
      ctx.fillStyle = row.entry.body;
      ctx.fillRect(W / 2 - 216, y - 20, 26, 18);
      ctx.fillStyle = '#ffffff';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(row.entry.name, W / 2 - 178, y);
      ctx.textAlign = 'right';
      ctx.font = '600 20px system-ui, sans-serif';
      const detail = row.finished
        ? (i === 0 ? formatTime(row.finishTime) : `+${(row.finishTime - rows[0].finishTime).toFixed(1)}s`)
        : `${Math.max(0, Math.floor((rows[0].dist - row.dist) / 90))}m behind`;
      ctx.fillText(detail, W / 2 + 270, y);
    });
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.hudTeal;
    ctx.font = '900 24px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER TO RACE AGAIN', W / 2, 580);
  }
}
