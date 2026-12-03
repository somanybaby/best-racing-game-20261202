// APEX GP — a pseudo-3D grand prix racer.
// config.js: every tuning constant for the renderer, the physics and the race rules.

export const VIEW = {
  width: 1280,
  height: 720,
};

export const ROAD = {
  segmentLength: 200, // world units per road segment
  rumbleLength: 3, // segments per rumble-strip colour band
  roadWidth: 2100, // half-width of the tarmac in world units
  lanes: 3,
  cameraHeight: 1150,
  cameraDepth: 0.84, // 1 / tan(fov/2), fov ~ 100 degrees
  drawDistance: 150, // segments rendered ahead of the camera
  fogDensity: 5, // exponential fog strength
  fieldOfView: 100,
};

export const CAR = {
  maxSpeed: 12000, // world units per second at full throttle
  accel: 2600, // throttle acceleration
  braking: -8200,
  decel: -900, // coasting drag
  offRoadDecel: -5200,
  offRoadLimit: 3200, // top speed while all wheels are off the tarmac
  steerRate: 2.35, // lateral speed at full lock, in road half-widths per second
  centrifugal: 0.31, // how hard a curve throws the car outward
  width: 0.34, // car width in road half-widths, for collisions
  lengthSegments: 1.6, // car length in segments, for collisions
};

export const RACE = {
  laps: 3,
  rivals: 7,
  countdownSeconds: 3.6,
  gridRows: 4,
};

export const PALETTE = {
  skyTop: '#1b2a6b',
  skyMid: '#7a3b8f',
  skyLow: '#e8643c',
  skyHorizon: '#ffb347',
  sun: '#ffd76e',
  mountainFar: '#3a2a63',
  mountainNear: '#241a45',
  grassLight: '#3f9e4d',
  grassDark: '#378a43',
  rumbleLight: '#f2f2f2',
  rumbleDark: '#d63a2f',
  roadLight: '#5a5f6a',
  roadDark: '#545862',
  lane: '#e8e8e8',
  fog: '#e8906a',
  hudPanel: 'rgba(10, 14, 34, 0.72)',
  hudEdge: 'rgba(255, 183, 71, 0.85)',
  hudText: '#ffffff',
  hudAccent: '#ffb347',
  hudTeal: '#2ee6c8',
};

// The eight-car field. Silhouettes differ on purpose: the player drives a winged GT coupe,
// rivals mix open-wheelers, coupes and hatches so every car reads at a glance.
export const FIELD = [
  { name: 'YOU', shape: 'gt', body: '#12b5a5', accent: '#ffb347', skill: 1.0 },
  { name: 'VEX', shape: 'f1', body: '#e63b2e', accent: '#ffffff', skill: 0.985 },
  { name: 'MIRA', shape: 'gt', body: '#7a3bff', accent: '#ffd76e', skill: 0.978 },
  { name: 'KOBA', shape: 'hatch', body: '#f5f5f5', accent: '#e63b2e', skill: 0.97 },
  { name: 'SABLE', shape: 'f1', body: '#23283b', accent: '#2ee6c8', skill: 0.962 },
  { name: 'OTTO', shape: 'gt', body: '#ff8c1a', accent: '#23283b', skill: 0.955 },
  { name: 'LUNE', shape: 'hatch', body: '#2e7de6', accent: '#ffffff', skill: 0.947 },
  { name: 'PIKE', shape: 'f1', body: '#ffd21a', accent: '#23283b', skill: 0.94 },
];

export const TRACK_NAME = 'SUNSET RING';
export const GAME_TITLE = 'APEX GP';
