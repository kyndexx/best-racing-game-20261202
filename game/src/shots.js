// Deterministic stills of the real race: ?shot=start|play|finish|settle&seed=1
import { driveLine } from './autopilot.js';
import { beginRace, stepRace } from './sim.js';

export function readShot(params) {
  const shot = params.get('shot');
  if (shot === 'start' || shot === 'play' || shot === 'finish' || shot === 'settle') return shot;
  return null;
}

function coverReady(car) {
  return car.laps === 1 && car.progress > 0.44 && car.progress < 0.5 && car.speed > 250;
}

function finishReady(car) {
  return car.laps === 2 && car.progress > 0.955;
}

export function applyShot(game, shot) {
  game.shotView = shot === 'finish' ? 'finish' : 'wide';
  game.time = 9.5;
  if (shot === 'start') {
    game.mode = 'title';
    return;
  }
  beginRace(game);
  game.mode = 'race';
  game.countLeft = 0;
  game.goFlash = 0;
  const player = game.cars[0];
  for (let frame = 0; frame < 60 * 90; frame++) {
    const events = stepRace(game, 1 / 60, driveLine(player, game.track));
    if (shot === 'play' && coverReady(player)) return;
    if (shot === 'finish' && finishReady(player)) return;
    if (shot === 'settle' && (events.finish || game.mode === 'finish' || game.mode === 'over')) return;
  }
}
