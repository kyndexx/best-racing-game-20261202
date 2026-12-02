// Rally skiffs: arcade steering, drift, and the four-car field.
import { clamp, wrapAngle } from './math.js';
import { nearestOnTrack, walkForward } from './track.js';

function makeCar(spec) {
  return {
    id: spec.id,
    name: spec.name,
    sprite: spec.sprite,
    color: spec.color,
    cabin: spec.cabin,
    accent: spec.accent,
    ai: spec.ai,
    look: spec.look,
    pace: spec.pace,
    band: spec.band,
    line: spec.line,
    maxSpeed: spec.maxSpeed,
    corner: spec.corner,
    accel: spec.accel,
    brakePower: spec.brakePower,
    drag: spec.drag,
    turn: spec.turn,
    reverse: 150,
    x: 0,
    y: 0,
    heading: 0,
    speed: 0,
    lat: 0,
    index: 0,
    prevIndex: 0,
    progress: 0,
    laps: 0,
    sinceLap: 0,
    lapStart: 0,
    lastLap: null,
    bestLap: Infinity,
    flood: 0,
    boost: 0,
    draftCd: 0,
    stuck: 0,
    trail: [],
    skids: [],
    outside: false,
    deep: false,
    skidding: false,
    braking: false,
  };
}

export function createField() {
  return [
    makeCar({
      id: 'cinder',
      name: 'CINDER MOTH',
      sprite: 'wedge',
      ai: false,
      color: '#ff3b2f',
      cabin: '#ffe7c2',
      accent: '#fff6d8',
      look: 18,
      pace: 1,
      band: 0,
      line: 0,
      maxSpeed: 438,
      corner: 268,
      accel: 310,
      brakePower: 580,
      drag: 0.16,
      turn: 2.95,
    }),
    makeCar({
      id: 'reed',
      name: 'REED SKIFF',
      sprite: 'skiff',
      ai: true,
      color: '#12c8ae',
      cabin: '#e7fff8',
      accent: '#d7fff4',
      look: 16,
      pace: 0.955,
      band: 0.46,
      line: 18,
      maxSpeed: 408,
      corner: 252,
      accel: 286,
      brakePower: 530,
      drag: 0.17,
      turn: 2.72,
    }),
    makeCar({
      id: 'violet',
      name: 'VIOLET WICK',
      sprite: 'mast',
      ai: true,
      color: '#b57bff',
      cabin: '#f4e9ff',
      accent: '#f3e8ff',
      look: 14,
      pace: 0.948,
      band: 0.5,
      line: -16,
      maxSpeed: 402,
      corner: 246,
      accel: 274,
      brakePower: 510,
      drag: 0.18,
      turn: 2.78,
    }),
    makeCar({
      id: 'gold',
      name: 'GOLD EMBER',
      sprite: 'ember',
      ai: true,
      color: '#ffb703',
      cabin: '#fff1cc',
      accent: '#fff8e4',
      look: 13,
      pace: 0.962,
      band: 0.44,
      line: 12,
      maxSpeed: 416,
      corner: 242,
      accel: 294,
      brakePower: 500,
      drag: 0.17,
      turn: 2.64,
    }),
  ];
}

export function placeOnGrid(cars, track) {
  const n = track.count;
  const lead = 210;
  const rowGap = 92;
  for (let i = 0; i < cars.length; i++) {
    const row = Math.floor(i / 2);
    const side = i % 2 === 0 ? -1 : 1;
    const index = walkForward(track, track.finishIndex, lead - row * rowGap);
    const p = track.points[index];
    const car = cars[i];
    const lateral = side * 20;
    car.x = p.x + p.nx * lateral;
    car.y = p.y + p.ny * lateral;
    car.heading = p.heading;
    car.index = index;
    car.prevIndex = index;
    car.progress = ((index - track.finishIndex + n) % n) / n;
    car.speed = 0;
    car.lat = 0;
    car.laps = 0;
    car.sinceLap = 0;
    car.lapStart = 0;
    car.lastLap = null;
    car.flood = 0;
    car.boost = 0;
    car.draftCd = 0;
    car.stuck = 0;
    car.trail = [];
    car.skids = [];
    car.outside = false;
    car.deep = false;
    car.skidding = false;
    car.braking = false;
  }
}

export function stepCar(car, input, track, dt, role) {
  const steer = clamp(input.steer || 0, -1, 1);
  const throttle = clamp(input.throttle || 0, 0, 1);
  const brake = clamp(input.brake || 0, 0, 1);
  const drift = !!input.drift;
  car.prevIndex = car.index;
  car.braking = brake > 0.2;

  const speedTurn = clamp(Math.abs(car.speed) / 150, 0.22, 1);
  const fast = 1 / (1 + Math.max(0, Math.abs(car.speed) - 255) / 360);
  const driftTurn = drift ? 1.38 : 1;
  const direction = car.speed < -8 ? -1 : 1;
  car.heading = wrapAngle(car.heading + steer * car.turn * speedTurn * fast * driftTurn * direction * dt);

  const hint = nearestOnTrack(track, car.x, car.y, car.index);
  const outside = hint.dist > track.halfWidth;
  const grip = outside ? 1.35 : drift ? 2.05 : 8.6;
  car.lat += steer * car.speed * (drift ? 1.2 : 0.4) * dt;
  car.lat *= Math.exp(-grip * dt);
  car.lat = clamp(car.lat, -260, 260);

  if (throttle) car.speed += car.accel * throttle * dt;
  if (brake) car.speed -= car.brakePower * brake * dt;
  if (!throttle && !brake) car.speed -= car.speed * 0.42 * dt;
  car.speed -= car.speed * car.drag * dt;
  if (outside) car.speed *= Math.exp(-1.7 * dt);
  if (car.boost > 0) {
    car.speed += 150 * dt;
    car.boost -= dt;
  }
  const cap = car.maxSpeed + (car.boost > 0 ? 48 : 0);
  car.speed = clamp(car.speed, -car.reverse, cap);

  const hx = Math.cos(car.heading);
  const hy = Math.sin(car.heading);
  const px = Math.cos(car.heading + Math.PI / 2);
  const py = Math.sin(car.heading + Math.PI / 2);
  car.x += (hx * car.speed + px * car.lat) * dt;
  car.y += (hy * car.speed + py * car.lat) * dt;

  let landed = nearestOnTrack(track, car.x, car.y, hint.index);
  if (landed.dist > track.halfWidth) {
    const pull = role === 'ai' ? 0.72 : 0.26;
    const p = landed.point;
    car.x += (p.x - car.x) * pull;
    car.y += (p.y - car.y) * pull;
    landed = nearestOnTrack(track, car.x, car.y, landed.index);
  }
  car.index = landed.index;
  car.outside = landed.dist > track.halfWidth * 0.98;
  car.deep = landed.dist > track.halfWidth + 62;

  car.draftCd = Math.max(0, car.draftCd - dt);
  if (car.draftCd <= 0 && car.speed > 70) {
    for (const draft of track.drafts) {
      if (Math.hypot(car.x - draft.x, car.y - draft.y) < 32) {
        car.boost = 0.65;
        car.draftCd = 8;
        car.speed = Math.min(cap, car.speed + 55);
        break;
      }
    }
  }

  if (role === 'ai') {
    if (car.speed < 48 && throttle > 0) {
      car.stuck += dt;
      if (car.stuck > 1.05) {
        car.speed = 170;
        car.stuck = 0;
        car.lat = 0;
        car.heading = landed.point.heading;
        car.x += (landed.point.x - car.x) * 0.65;
        car.y += (landed.point.y - car.y) * 0.65;
      }
    } else {
      car.stuck = 0;
    }
  }

  if (car.speed > 90) {
    car.trail.push({ x: car.x, y: car.y });
    if (car.trail.length > 18) car.trail.shift();
  } else if (car.trail.length) {
    car.trail.shift();
  }

  car.skidding = Math.abs(car.lat) > 78 || (drift && Math.abs(car.speed) > 140);
  if (car.skidding) {
    car.skids.push({ x: car.x + px * 11, y: car.y + py * 11 });
    car.skids.push({ x: car.x - px * 11, y: car.y - py * 11 });
    if (car.skids.length > 90) car.skids.splice(0, car.skids.length - 90);
  }
}

export function separateCars(cars) {
  const radius = 30;
  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const dist = Math.hypot(dx, dy) || 0.0001;
      if (dist >= radius) continue;
      const push = (radius - dist) * 0.5;
      dx /= dist;
      dy /= dist;
      a.x -= dx * push;
      a.y -= dy * push;
      b.x += dx * push;
      b.y += dy * push;
      const share = (a.speed - b.speed) * 0.08;
      a.speed -= share;
      b.speed += share;
    }
  }
}
