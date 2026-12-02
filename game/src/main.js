// Lantern Delta Rally — boot the canal race, read input, and paint frames.
import { createAudio } from './audio.js';
import { attachInput, takePresses } from './input.js';
import { clamp, lerp, wrapAngle } from './math.js';
import { drawScene, frameTrack } from './render.js';
import { applyShot, readShot } from './shots.js';
import { beginRace, createRace, lapReadout, speedReadout, stepRace } from './sim.js';

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = readShot(params);
const seed = Number(params.get('seed') || '1') || 1;
const game = createRace(seed);
const input = attachInput(canvas);
const audio = createAudio();
const view = { w: 1280, h: 720, dpr: 1, cam: { x: 0, y: 0, zoom: 1 }, camMode: 'wide' };

function resize() {
  view.w = window.innerWidth;
  view.h = window.innerHeight;
  view.dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(view.w * view.dpr);
  canvas.height = Math.round(view.h * view.dpr);
}

function playerDrive() {
  const held = input.held;
  let steer = 0;
  if (held.left) steer -= 1;
  if (held.right) steer += 1;
  let throttle = held.up ? 1 : 0;
  let brake = held.down ? 1 : 0;
  if (input.mouse.live && game.mode === 'race') {
    const car = game.cars[0];
    const sx = (car.x - view.cam.x) * view.cam.zoom;
    const sy = (car.y - view.cam.y) * view.cam.zoom;
    const dx = input.mouse.x - sx;
    const dy = input.mouse.y - sy;
    if (Math.hypot(dx, dy) > 28 && Math.abs(steer) < 0.05) {
      steer = clamp(wrapAngle(Math.atan2(dy, dx) - car.heading) / 0.48, -1, 1);
    }
    if (input.mouse.left) throttle = 1;
    if (input.mouse.right) brake = 1;
  }
  return { steer, throttle, brake, drift: held.drift && game.mode === 'race' };
}

function assignCam(next, dt, snap) {
  if (snap) {
    view.cam.x = next.x;
    view.cam.y = next.y;
    view.cam.zoom = next.zoom;
    return;
  }
  const blend = 1 - Math.exp(-4.5 * dt);
  view.cam.x = lerp(view.cam.x, next.x, blend);
  view.cam.y = lerp(view.cam.y, next.y, blend);
  view.cam.zoom = lerp(view.cam.zoom, next.zoom, blend);
}

function updateCamera(dt, snap) {
  const shotView = game.shotView;
  const mode = shotView || (game.mode === 'race' || game.mode === 'count' ? 'chase' : 'wide');
  view.camMode = mode;
  if (mode === 'finish') {
    const gate = game.track.points[game.track.finishIndex];
    const car = game.cars[0];
    const zoom = 1.65;
    const cx = gate.x * 0.42 + car.x * 0.58;
    const cy = gate.y * 0.42 + car.y * 0.58;
    assignCam({ zoom, x: cx - view.w / (2 * zoom), y: cy - view.h / (2 * zoom) }, dt, snap);
    return;
  }
  if (mode === 'chase') {
    const car = game.cars[0];
    const zoom = 1.7 - Math.min(Math.abs(car.speed) / 1200, 0.24);
    const look = 120;
    const tx = car.x + Math.cos(car.heading) * look;
    const ty = car.y + Math.sin(car.heading) * look;
    assignCam({
      zoom,
      x: tx - view.w / (2 * zoom),
      y: ty - view.h / (2 * zoom),
    }, dt, snap);
    return;
  }
  assignCam(frameTrack(game.track, view.w, view.h), dt, snap);
}

function onMenu(presses) {
  const menu = game.mode === 'title' || game.mode === 'finish' || game.mode === 'over';
  if (presses.restart || (menu && (presses.click || presses.start))) {
    audio.unlock();
    beginRace(game);
  }
}

function writeStatus() {
  const car = game.cars[0];
  if (!status) return;
  if (game.mode === 'title') status.textContent = 'Lantern Delta Rally. Click or press Enter to start.';
  else if (game.mode === 'count') status.textContent = `Starting in ${Math.max(1, Math.ceil(game.countLeft))}.`;
  else if (game.mode === 'race') status.textContent = `Lap ${lapReadout(car, game.totalLaps)}, ${speedReadout(car)} kilometers per hour.`;
  else if (game.result) status.textContent = `${game.result.outcome}. Time ${game.result.time.toFixed(2)} seconds. Press R to race again.`;
}

window.__rally = {
  snapshot() {
    const car = game.cars[0];
    return {
      mode: game.mode,
      lap: lapReadout(car, game.totalLaps),
      laps: car.laps,
      speed: Number(speedReadout(car)),
      progress: Number(car.progress.toFixed(3)),
      time: Number(game.raceTime.toFixed(2)),
      result: game.result,
      x: Math.round(car.x),
      y: Math.round(car.y),
      zoom: Number(view.cam.zoom.toFixed(3)),
    };
  },
};

resize();
window.addEventListener('resize', resize);

if (shot) {
  applyShot(game, shot);
  updateCamera(0, true);
  drawScene(ctx, game, view);
  document.body.dataset.ready = '1';
  const hold = () => {
    drawScene(ctx, game, view);
    requestAnimationFrame(hold);
  };
  requestAnimationFrame(hold);
} else {
  updateCamera(0, true);
  let last = performance.now();
  let acc = 0;
  const step = 1 / 60;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    onMenu(takePresses(input));
    acc += dt;
    let guard = 0;
    while (acc >= step && guard < 5) {
      const events = stepRace(game, step, playerDrive());
      if (events.tick) audio.blip(events.tick);
      if (events.go) audio.go();
      if (events.lap) audio.lap();
      if (events.finish) audio.finish();
      if (events.sunk) audio.sink();
      acc -= step;
      guard++;
    }
    updateCamera(dt, false);
    audio.engine(game);
    drawScene(ctx, game, view);
    writeStatus();
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
