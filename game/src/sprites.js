// sprites.js: every picture in the game is painted here onto offscreen canvases at boot.
// Cars are rear views told apart by silhouette: a winged GT coupe, an open-wheeler with
// exposed tyres and a tall rear wing, and a boxy hatch. Roadside art (trees, billboards,
// grandstands, the start gantry, braking boards, tyre stacks, cones) is painted the same way.

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.max(0, Math.round(((n >> 16) & 255) * f)));
  const g = Math.min(255, Math.max(0, Math.round(((n >> 8) & 255) * f)));
  const b = Math.min(255, Math.max(0, Math.round((n & 255) * f)));
  return `rgb(${r},${g},${b})`;
}

function wheel(ctx, x, y, w, h) {
  ctx.fillStyle = '#101216';
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(w, h) * 0.32);
  ctx.fill();
  ctx.fillStyle = '#2c3038';
  ctx.beginPath();
  ctx.roundRect(x + w * 0.18, y + h * 0.1, w * 0.64, h * 0.8, Math.min(w, h) * 0.24);
  ctx.fill();
}

function gtCar(body, accent) {
  const c = makeCanvas(320, 190);
  const x = c.getContext('2d');
  wheel(x, 18, 108, 46, 74);
  wheel(x, 256, 108, 46, 74);
  // rear wing on two pylons
  x.fillStyle = shade(body, 0.55);
  x.fillRect(88, 26, 12, 44);
  x.fillRect(220, 26, 12, 44);
  x.fillStyle = shade(body, 0.8);
  x.beginPath();
  x.roundRect(46, 8, 228, 26, 8);
  x.fill();
  x.fillStyle = accent;
  x.fillRect(46, 26, 228, 6);
  // haunches and deck
  x.fillStyle = body;
  x.beginPath();
  x.roundRect(34, 74, 252, 78, 26);
  x.fill();
  x.fillStyle = shade(body, 1.18);
  x.beginPath();
  x.roundRect(58, 62, 204, 34, 16);
  x.fill();
  // cabin glass
  x.fillStyle = '#16202e';
  x.beginPath();
  x.roundRect(96, 44, 128, 34, 14);
  x.fill();
  x.fillStyle = 'rgba(140,210,255,0.5)';
  x.fillRect(106, 50, 44, 8);
  // light bar, diffuser, exhausts
  x.fillStyle = '#ff2e4d';
  x.beginPath();
  x.roundRect(52, 104, 216, 12, 6);
  x.fill();
  x.fillStyle = '#14161c';
  x.fillRect(66, 132, 188, 20);
  x.fillStyle = '#c8ccd4';
  x.fillRect(120, 138, 20, 8);
  x.fillRect(180, 138, 20, 8);
  // number roundel
  x.fillStyle = '#ffffff';
  x.beginPath();
  x.arc(160, 92, 17, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#23283b';
  x.font = 'bold 20px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText('7', 160, 99);
  return c;
}

function f1Car(body, accent) {
  const c = makeCanvas(320, 200);
  const x = c.getContext('2d');
  // exposed wheels, wider than the body
  wheel(x, 6, 96, 52, 92);
  wheel(x, 262, 96, 52, 92);
  wheel(x, 30, 128, 34, 56);
  wheel(x, 256, 128, 34, 56);
  // tall rear wing with endplates
  x.fillStyle = shade(body, 0.5);
  x.fillRect(150, 30, 20, 58);
  x.fillStyle = body;
  x.beginPath();
  x.roundRect(70, 10, 180, 24, 6);
  x.fill();
  x.fillStyle = shade(body, 0.75);
  x.fillRect(64, 4, 12, 44);
  x.fillRect(244, 4, 12, 44);
  x.fillStyle = accent;
  x.fillRect(70, 28, 180, 5);
  // engine cover tapering to the airbox
  x.fillStyle = body;
  x.beginPath();
  x.moveTo(118, 150);
  x.lineTo(138, 84);
  x.lineTo(182, 84);
  x.lineTo(202, 150);
  x.closePath();
  x.fill();
  x.fillStyle = shade(body, 1.2);
  x.beginPath();
  x.roundRect(140, 62, 40, 30, 10);
  x.fill();
  // driver helmet
  x.fillStyle = accent;
  x.beginPath();
  x.arc(160, 96, 16, 0, Math.PI * 2);
  x.fill();
  x.fillStyle = '#16202e';
  x.fillRect(146, 90, 28, 7);
  // floor, rain light, exhaust
  x.fillStyle = '#14161c';
  x.fillRect(96, 148, 128, 22);
  x.fillStyle = '#ff2e4d';
  x.fillRect(152, 132, 16, 10);
  x.fillStyle = '#c8ccd4';
  x.fillRect(152, 156, 16, 7);
  return c;
}

function hatchCar(body, accent) {
  const c = makeCanvas(300, 210);
  const x = c.getContext('2d');
  wheel(x, 16, 128, 44, 72);
  wheel(x, 240, 128, 44, 72);
  // tall boxy hatch body
  x.fillStyle = body;
  x.beginPath();
  x.roundRect(38, 40, 224, 122, 18);
  x.fill();
  x.fillStyle = shade(body, 1.15);
  x.beginPath();
  x.roundRect(38, 40, 224, 26, 13);
  x.fill();
  // big rear window with wiper
  x.fillStyle = '#16202e';
  x.beginPath();
  x.roundRect(62, 58, 176, 56, 10);
  x.fill();
  x.strokeStyle = 'rgba(200,220,255,0.65)';
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(150, 110);
  x.lineTo(196, 70);
  x.stroke();
  // roof spoiler and stripe
  x.fillStyle = accent;
  x.beginPath();
  x.roundRect(56, 30, 188, 14, 6);
  x.fill();
  x.fillRect(38, 124, 224, 10);
  // tail lights and plate
  x.fillStyle = '#ff2e4d';
  x.beginPath();
  x.roundRect(48, 138, 34, 16, 5);
  x.roundRect(218, 138, 34, 16, 5);
  x.fill();
  x.fillStyle = '#f5f5f5';
  x.fillRect(122, 140, 56, 18);
  x.fillStyle = '#23283b';
  x.font = 'bold 13px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText('GP-8', 150, 153);
  return c;
}

export function carSprite(fieldEntry) {
  if (fieldEntry.shape === 'f1') return f1Car(fieldEntry.body, fieldEntry.accent);
  if (fieldEntry.shape === 'hatch') return hatchCar(fieldEntry.body, fieldEntry.accent);
  return gtCar(fieldEntry.body, fieldEntry.accent);
}

function pineTree() {
  const c = makeCanvas(160, 300);
  const x = c.getContext('2d');
  x.fillStyle = '#5a3d22';
  x.fillRect(72, 238, 16, 58);
  const tiers = [[80, 6, 46], [80, 66, 62], [80, 132, 78], [80, 196, 92]];
  for (const [cx, top, half] of tiers) {
    x.fillStyle = '#1e6b34';
    x.beginPath();
    x.moveTo(cx - half, top + 74);
    x.lineTo(cx, top);
    x.lineTo(cx + half, top + 74);
    x.closePath();
    x.fill();
    x.fillStyle = '#2c8a46';
    x.beginPath();
    x.moveTo(cx - half * 0.55, top + 74);
    x.lineTo(cx, top + 16);
    x.lineTo(cx + half * 0.55, top + 74);
    x.closePath();
    x.fill();
  }
  return c;
}

function oakTree() {
  const c = makeCanvas(220, 280);
  const x = c.getContext('2d');
  x.fillStyle = '#5a3d22';
  x.beginPath();
  x.moveTo(102, 280);
  x.lineTo(108, 170);
  x.lineTo(120, 170);
  x.lineTo(126, 280);
  x.closePath();
  x.fill();
  const blobs = [[110, 96, 74], [58, 128, 46], [164, 126, 48], [110, 52, 44], [80, 150, 40], [146, 152, 42]];
  for (const [cx, cy, r] of blobs) {
    x.fillStyle = '#2c7a3a';
    x.beginPath();
    x.arc(cx, cy, r, 0, Math.PI * 2);
    x.fill();
  }
  for (const [cx, cy, r] of blobs) {
    x.fillStyle = '#3f9e4d';
    x.beginPath();
    x.arc(cx - r * 0.25, cy - r * 0.3, r * 0.55, 0, Math.PI * 2);
    x.fill();
  }
  return c;
}

function billboard(text, bg, fg, sub) {
  const c = makeCanvas(420, 200);
  const x = c.getContext('2d');
  x.fillStyle = '#3a3f4a';
  x.fillRect(60, 150, 16, 50);
  x.fillRect(344, 150, 16, 50);
  x.fillStyle = bg;
  x.beginPath();
  x.roundRect(6, 6, 408, 148, 12);
  x.fill();
  x.strokeStyle = fg;
  x.lineWidth = 6;
  x.beginPath();
  x.roundRect(14, 14, 392, 132, 8);
  x.stroke();
  x.fillStyle = fg;
  x.textAlign = 'center';
  x.font = '900 62px system-ui, sans-serif';
  x.fillText(text, 210, 88);
  x.font = '700 26px system-ui, sans-serif';
  x.fillText(sub, 210, 128);
  return c;
}

function grandstand() {
  const c = makeCanvas(560, 300);
  const x = c.getContext('2d');
  x.fillStyle = '#2b3040';
  x.fillRect(0, 60, 560, 240);
  // crowd: deterministic speckle of coloured dots
  const crowd = ['#ffb347', '#2ee6c8', '#f5f5f5', '#e63b2e', '#2e7de6', '#ffd21a'];
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) {
    x.fillStyle = crowd[(rnd() * crowd.length) | 0];
    x.fillRect(10 + rnd() * 540, 92 + rnd() * 180, 5, 5);
  }
  // roof and banner
  x.fillStyle = '#171c2c';
  x.beginPath();
  x.moveTo(-6, 66);
  x.lineTo(566, 66);
  x.lineTo(540, 18);
  x.lineTo(20, 18);
  x.closePath();
  x.fill();
  x.fillStyle = '#ffb347';
  x.fillRect(0, 66, 560, 10);
  x.fillStyle = '#ffffff';
  x.font = '900 30px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText('SUNSET RING', 280, 52);
  return c;
}

function pitwall() {
  const c = makeCanvas(320, 90);
  const x = c.getContext('2d');
  x.fillStyle = '#dfe3ea';
  x.fillRect(0, 30, 320, 60);
  x.fillStyle = '#d63a2f';
  x.fillRect(0, 30, 320, 12);
  x.fillStyle = '#23283b';
  x.font = '900 30px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText('PIT LANE', 160, 72);
  return c;
}

function tireStack() {
  const c = makeCanvas(120, 110);
  const x = c.getContext('2d');
  const rows = [86, 56, 26];
  rows.forEach((y, r) => {
    x.fillStyle = r % 2 ? '#f2f2f2' : '#d63a2f';
    x.beginPath();
    x.roundRect(8, y, 104, 26, 12);
    x.fill();
    x.fillStyle = '#14161c';
    x.beginPath();
    x.ellipse(60, y + 13, 30, 8, 0, 0, Math.PI * 2);
    x.fill();
  });
  return c;
}

function cone() {
  const c = makeCanvas(70, 90);
  const x = c.getContext('2d');
  x.fillStyle = '#e8641e';
  x.beginPath();
  x.moveTo(14, 84);
  x.lineTo(30, 10);
  x.lineTo(40, 10);
  x.lineTo(56, 84);
  x.closePath();
  x.fill();
  x.fillStyle = '#ffffff';
  x.fillRect(24, 44, 22, 10);
  x.fillStyle = '#b34a14';
  x.fillRect(4, 84, 62, 6);
  return c;
}

function brakeBoard(text) {
  const c = makeCanvas(110, 150);
  const x = c.getContext('2d');
  x.fillStyle = '#3a3f4a';
  x.fillRect(50, 92, 10, 58);
  x.fillStyle = '#ffd21a';
  x.beginPath();
  x.roundRect(5, 5, 100, 92, 8);
  x.fill();
  x.strokeStyle = '#23283b';
  x.lineWidth = 5;
  x.beginPath();
  x.roundRect(9, 9, 92, 84, 6);
  x.stroke();
  x.fillStyle = '#23283b';
  x.font = '900 44px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText(text, 55, 66);
  return c;
}

// The start gantry spans the whole road: drawn wide, centred on offset 0.
function gantry() {
  const c = makeCanvas(900, 300);
  const x = c.getContext('2d');
  x.fillStyle = '#2b3040';
  x.fillRect(28, 60, 26, 240);
  x.fillRect(846, 60, 26, 240);
  x.fillRect(10, 34, 880, 30);
  // truss diagonals
  x.strokeStyle = '#4a5164';
  x.lineWidth = 6;
  for (let i = 0; i < 12; i++) {
    x.beginPath();
    x.moveTo(40 + i * 70, 64);
    x.lineTo(75 + i * 70, 34);
    x.stroke();
  }
  // banner with chequered ends
  x.fillStyle = '#171c2c';
  x.fillRect(120, 70, 660, 84);
  for (let r = 0; r < 3; r++) {
    for (let col = 0; col < 4; col++) {
      x.fillStyle = (r + col) % 2 ? '#ffffff' : '#14161c';
      x.fillRect(120 + col * 22, 70 + r * 28, 22, 28);
      x.fillRect(692 + col * 22, 70 + r * 28, 22, 28);
    }
  }
  x.fillStyle = '#ffb347';
  x.font = '900 52px system-ui, sans-serif';
  x.textAlign = 'center';
  x.fillText('APEX GP', 450, 128);
  x.fillStyle = '#ffffff';
  x.font = '700 22px system-ui, sans-serif';
  x.fillText('SUNSET RING · 3 LAPS', 450, 150);
  return c;
}

export function buildSprites(field) {
  const sprites = {
    pine: pineTree(),
    oak: oakTree(),
    billboardApex: billboard('APEX GP', '#171c2c', '#ffb347', 'SUNSET RING'),
    billboardTurbo: billboard('TURBO', '#7a1f1f', '#ffd76e', 'FEEL THE BOOST'),
    billboardNitro: billboard('NITRO+', '#0d3b4c', '#2ee6c8', 'PURE OCTANE'),
    billboardSpeedway: billboard('VELOCITY', '#23283b', '#ffffff', 'RACE WEEKEND'),
    grandstand: grandstand(),
    pitwall: pitwall(),
    tires: tireStack(),
    cone: cone(),
    board150: brakeBoard('150'),
    board100: brakeBoard('100'),
    board50: brakeBoard('50'),
    gantry: gantry(),
    cars: field.map(carSprite),
  };
  return sprites;
}
