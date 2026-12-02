// Look-ahead driver used by rivals and by screenshot autopilot.
import { clamp, wrapAngle } from './math.js';

export function driveLine(car, track, paceCar) {
  const points = track.points;
  const n = track.count;
  const index = car.index || 0;
  const look = car.look;
  const ahead = points[(index + look) % n];
  const aimX = ahead.x + ahead.nx * car.line;
  const aimY = ahead.y + ahead.ny * car.line;
  const desired = Math.atan2(aimY - car.y, aimX - car.x);
  const steer = clamp(wrapAngle(desired - car.heading) / 0.42, -1, 1);

  let curve = 0;
  for (let k = 3; k <= 24; k += 3) curve += points[(index + k) % n].curve;
  let target = car.maxSpeed * car.pace;
  if (curve > 0.62) target = car.corner * car.pace;
  else if (curve > 0.34) target = (car.corner + 70) * car.pace;
  else if (curve > 0.18) target = car.maxSpeed * car.pace * 0.78;

  if (paceCar) {
    const gap = paceCar.laps + paceCar.progress - (car.laps + car.progress);
    target *= 1 + clamp(gap, -0.45, 0.45) * car.band;
  }

  const throttle = car.speed < target ? 1 : 0;
  const brake = car.speed > target + 36 ? 1 : 0;
  return { steer, throttle, brake, drift: false };
}
