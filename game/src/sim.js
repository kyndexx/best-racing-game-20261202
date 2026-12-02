// Race states, laps, flood, and the fixed-step update shared by play and shots.
import { createField, placeOnGrid, separateCars, stepCar } from './car.js';
import { driveLine } from './autopilot.js';
import { buildTrack, nearestOnTrack } from './track.js';

export const TOTAL_LAPS = 3;

export function createRace(seed = 1) {
  const track = buildTrack(seed);
  const cars = createField();
  const game = {
    seed,
    track,
    cars,
    totalLaps: TOTAL_LAPS,
    mode: 'title',
    countLeft: 0,
    goFlash: 0,
    raceTime: 0,
    bestLap: Infinity,
    record: Infinity,
    lapFlash: 0,
    lapFlashText: '',
    result: null,
    time: 4,
    shotView: null,
  };
  placeOnGrid(cars, track);
  return game;
}

export function beginRace(game) {
  placeOnGrid(game.cars, game.track);
  game.mode = 'count';
  game.countLeft = 3;
  game.goFlash = 0;
  game.raceTime = 0;
  game.bestLap = Infinity;
  game.lapFlash = 0;
  game.lapFlashText = '';
  game.result = null;
}

function progressFrom(index, track) {
  const n = track.count;
  return ((index - track.finishIndex + n) % n) / n;
}

function passed(prev, next, gate, n) {
  const span = (next - prev + n) % n;
  const toGate = (gate - prev + n) % n;
  return span > 0 && toGate <= span;
}

function noteProgress(car, track) {
  const n = track.count;
  const prev = car.prevIndex;
  const near = nearestOnTrack(track, car.x, car.y, car.index);
  const next = near.index;
  let delta = next - prev;
  if (delta > n / 2) delta -= n;
  if (delta < -n / 2) delta += n;
  car.index = next;
  car.progress = progressFrom(next, track);
  if (Math.abs(delta) >= n * 0.08) return false;
  if (delta > 0) car.sinceLap += delta;
  if (delta > 0 && passed(prev, next, track.finishIndex, n) && car.sinceLap > n * 0.5) {
    car.laps += 1;
    car.sinceLap = 0;
    return true;
  }
  return false;
}

function standings(cars) {
  return [...cars].sort((a, b) => b.laps + b.progress - (a.laps + a.progress));
}

function sealResult(game, outcome, blurb) {
  const player = game.cars[0];
  const order = standings(game.cars);
  game.result = {
    outcome,
    blurb,
    time: game.raceTime,
    bestLap: game.bestLap,
    laps: outcome === 'CLEARED' ? game.totalLaps : player.laps,
    place: order.findIndex((car) => car === player),
    field: game.cars.length,
  };
}

export function lapReadout(car, total = TOTAL_LAPS) {
  const current = Math.min(car.laps, total - 1) + 1;
  return `${current}/${total}`;
}

export function speedReadout(car) {
  return String(Math.max(0, Math.round(Math.abs(car.speed) * 0.66)));
}

export function stepRace(game, dt, playerInput) {
  const events = { tick: null, go: false, lap: false, finish: false, sunk: false };
  game.time += dt;
  if (game.lapFlash > 0) game.lapFlash = Math.max(0, game.lapFlash - dt);

  if (game.mode === 'title' || game.mode === 'finish' || game.mode === 'over') return events;

  if (game.mode === 'count') {
    const before = Math.ceil(game.countLeft - 1e-6);
    game.countLeft -= dt;
    const after = game.countLeft > 0 ? Math.ceil(game.countLeft - 1e-6) : 0;
    if (after < before && after > 0) events.tick = after;
    if (game.countLeft <= 0) {
      game.mode = 'race';
      game.goFlash = 0.85;
      events.go = true;
      for (const car of game.cars) car.lapStart = 0;
    }
    return events;
  }

  if (game.goFlash > 0) game.goFlash = Math.max(0, game.goFlash - dt);
  game.raceTime += dt;

  const player = game.cars[0];
  stepCar(player, playerInput, game.track, dt, 'player');
  for (let i = 1; i < game.cars.length; i++) {
    const rival = game.cars[i];
    stepCar(rival, driveLine(rival, game.track, player), game.track, dt, 'ai');
  }
  separateCars(game.cars);

  for (const car of game.cars) {
    const crossed = noteProgress(car, game.track);
    if (!crossed) continue;
    if (car === player) {
      const lapTime = game.raceTime - car.lapStart;
      car.lastLap = lapTime;
      if (lapTime > 0.5 && lapTime < car.bestLap) car.bestLap = lapTime;
      if (lapTime > 0.5 && lapTime < game.bestLap) game.bestLap = lapTime;
      if (lapTime > 0.5 && lapTime < game.record) game.record = lapTime;
      car.lapStart = game.raceTime;
      events.lap = true;
      if (car.laps >= game.totalLaps) {
        game.mode = 'finish';
        sealResult(game, 'CLEARED', 'THE TRIDENT IS YOURS');
        events.finish = true;
      } else {
        game.lapFlash = 1.15;
        game.lapFlashText = car.laps + 1 === game.totalLaps ? 'FINAL LAP' : `LAP ${car.laps + 1}`;
      }
    } else {
      car.lapStart = game.raceTime;
    }
  }

  if (game.mode === 'race') {
    if (player.deep) player.flood += dt;
    else player.flood = Math.max(0, player.flood - dt * 1.3);
    if (player.flood >= 4) {
      game.mode = 'over';
      sealResult(game, 'SUNK', 'THE CANAL TOOK THE LAMP');
      events.sunk = true;
    }
  }
  return events;
}
