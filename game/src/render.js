// Drawing for Lantern Delta Rally: canal, skiffs, and the large race HUD.
import { formatRaceTime, placeWord } from './math.js';
import { lapReadout, speedReadout } from './sim.js';

const FONT = 'Inter, "Liberation Sans", "Noto Sans", sans-serif';
const CREAM = '#fff8ea';
const GOLD = '#ffd36a';
const INK = '#140c06';

function font(px, weight) {
  return `${weight} ${Math.round(px)}px ${FONT}`;
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function panel(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 16);
  ctx.fillStyle = 'rgba(5, 8, 14, 0.9)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
}

function hero(ctx, text, x, y, px, fill) {
  ctx.font = font(px, 800);
  ctx.lineWidth = Math.max(4, px / 11);
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.miterLimit = 2;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

export function frameTrack(track, w, h) {
  const bounds = track.bounds;
  const padTop = Math.max(108, h * 0.15);
  const padBottom = Math.max(28, h * 0.05);
  const padX = Math.max(28, w * 0.03);
  const availW = Math.max(200, w - padX * 2);
  const availH = Math.max(200, h - padTop - padBottom);
  const zoom = Math.min(availW / bounds.w, availH / bounds.h);
  const viewCx = padX + availW / 2;
  const viewCy = padTop + availH / 2;
  const worldCx = (bounds.minX + bounds.maxX) / 2;
  const worldCy = (bounds.minY + bounds.maxY) / 2;
  return {
    zoom,
    x: worldCx - viewCx / zoom,
    y: worldCy - viewCy / zoom,
  };
}

function traceCenter(ctx, points) {
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
  ctx.closePath();
}

function drawWater(ctx, game, cam, view) {
  const pad = 500;
  const x = cam.x - pad;
  const y = cam.y - pad;
  const w = view.w / cam.zoom + pad * 2;
  const h = view.h / cam.zoom + pad * 2;
  const bounds = game.track.bounds;
  const cx = (bounds.minX + bounds.maxX) / 2;
  const cy = (bounds.minY + bounds.maxY) / 2;
  const glow = ctx.createRadialGradient(cx, cy - 40, 40, cx, cy, Math.max(bounds.w, bounds.h) * 0.62);
  glow.addColorStop(0, '#1a6d82');
  glow.addColorStop(0.42, '#0d4558');
  glow.addColorStop(1, '#071018');
  ctx.fillStyle = glow;
  ctx.fillRect(x, y, w, h);

  ctx.save();
  ctx.strokeStyle = 'rgba(186, 244, 232, 0.08)';
  ctx.lineWidth = 2;
  const time = game.time;
  for (let i = 0; i < 14; i++) {
    const base = y + ((i * 78 + time * 22) % h);
    ctx.beginPath();
    for (let sx = 0; sx <= w; sx += 36) {
      const yy = base + Math.sin(sx * 0.02 + time * 0.8 + i) * 5;
      if (sx === 0) ctx.moveTo(x + sx, yy);
      else ctx.lineTo(x + sx, yy);
    }
    ctx.stroke();
  }
  ctx.restore();

  for (const spark of game.track.sparkles) {
    const twinkle = 0.25 + Math.sin(time * 1.4 + spark.phase) * 0.15;
    ctx.fillStyle = `rgba(255, 236, 190, ${twinkle})`;
    ctx.fillRect(spark.x, spark.y, 2.2, 2.2);
  }
}

function drawReeds(ctx, track) {
  ctx.strokeStyle = '#1f6b45';
  ctx.lineWidth = 2;
  for (const reed of track.reeds) {
    ctx.save();
    ctx.translate(reed.x, reed.y);
    ctx.rotate(reed.lean);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(4, -reed.tall * 0.5, 0, -reed.tall);
    ctx.stroke();
    ctx.restore();
  }
}

function drawRoad(ctx, track) {
  const points = track.points;
  const half = track.halfWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  traceCenter(ctx, points);
  ctx.lineWidth = (half + 30) * 2;
  ctx.strokeStyle = '#10261f';
  ctx.stroke();
  ctx.lineWidth = (half + 8) * 2;
  ctx.strokeStyle = '#3d2814';
  ctx.stroke();
  ctx.lineWidth = half * 2;
  ctx.strokeStyle = '#e2ae34';
  ctx.stroke();
  ctx.lineWidth = half * 0.72;
  ctx.strokeStyle = '#f0c45a';
  ctx.stroke();

  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255, 248, 220, 0.9)';
  ctx.setLineDash([16, 22]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}

function drawBridges(ctx, track) {
  const half = track.halfWidth;
  ctx.strokeStyle = 'rgba(92, 58, 28, 0.55)';
  ctx.lineWidth = 3;
  const points = track.points;
  for (let i = 0; i < points.length; i += 3) {
    const p = points[i];
    if (!p.bridge) continue;
    ctx.beginPath();
    ctx.moveTo(p.x + p.nx * half, p.y + p.ny * half);
    ctx.lineTo(p.x - p.nx * half, p.y - p.ny * half);
    ctx.stroke();
    ctx.fillStyle = '#6b4a28';
    ctx.fillRect(p.x + p.nx * (half + 2) - 3, p.y + p.ny * (half + 2) - 3, 6, 6);
    ctx.fillRect(p.x - p.nx * (half + 2) - 3, p.y - p.ny * (half + 2) - 3, 6, 6);
  }
}

function drawDrafts(ctx, track, time) {
  for (const draft of track.drafts) {
    const pulse = 0.65 + Math.sin(time * 4 + draft.index) * 0.35;
    ctx.beginPath();
    ctx.arc(draft.x, draft.y, 16 + pulse * 6, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(255, 214, 110, ${0.45 + pulse * 0.4})`;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(draft.x, draft.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#fff1c2';
    ctx.fill();
  }
}

function drawCheckers(ctx, track) {
  const p = track.points[track.finishIndex];
  const half = track.halfWidth;
  const cols = 10;
  const rows = 3;
  const along = 46;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.heading);
  const cellW = along / rows;
  const cellH = (half * 2) / cols;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#141414' : '#f7f7f7';
      ctx.fillRect(-along / 2 + row * cellW, -half + col * cellH, cellW + 0.6, cellH + 0.6);
    }
  }
  ctx.restore();
}

function drawLanterns(ctx, track, time) {
  for (const lamp of track.lanterns) {
    const flicker = 0.75 + Math.sin(time * 3 + lamp.phase) * 0.25;
    const radius = 26 * flicker;
    const glow = ctx.createRadialGradient(lamp.x, lamp.y, 1, lamp.x, lamp.y, radius);
    glow.addColorStop(0, 'rgba(255, 196, 90, 0.55)');
    glow.addColorStop(1, 'rgba(255, 140, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2a2118';
    ctx.fillRect(lamp.x - 1.5, lamp.y, 3, 14);
    ctx.beginPath();
    ctx.arc(lamp.x, lamp.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = lamp.hue;
    ctx.fill();
  }
  for (const tip of track.tips) {
    const glow = ctx.createRadialGradient(tip.x, tip.y, 6, tip.x, tip.y, 78);
    glow.addColorStop(0, 'rgba(255, 220, 140, 0.95)');
    glow.addColorStop(0.35, 'rgba(255, 150, 50, 0.35)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(tip.x, tip.y, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3c4';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#ff9a3c';
    ctx.stroke();
  }
}

function drawSkids(ctx, cars) {
  ctx.fillStyle = 'rgba(28, 18, 10, 0.4)';
  for (const car of cars) {
    for (const mark of car.skids) {
      ctx.beginPath();
      ctx.arc(mark.x, mark.y, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawTrail(ctx, car) {
  const trail = car.trail;
  for (let i = 0; i < trail.length; i++) {
    const mark = trail[i];
    const age = (i + 1) / trail.length;
    ctx.globalAlpha = age * 0.28;
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.arc(mark.x, mark.y, 7 * age + 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function bodyPath(ctx, sprite) {
  ctx.beginPath();
  if (sprite === 'skiff') {
    ctx.moveTo(40, 0);
    ctx.lineTo(16, 9);
    ctx.lineTo(-30, 8);
    ctx.lineTo(-34, 0);
    ctx.lineTo(-30, -8);
    ctx.lineTo(16, -9);
  } else if (sprite === 'mast') {
    ctx.moveTo(28, 0);
    ctx.lineTo(8, 14);
    ctx.lineTo(-22, 12);
    ctx.lineTo(-26, 0);
    ctx.lineTo(-22, -12);
    ctx.lineTo(8, -14);
  } else if (sprite === 'ember') {
    ctx.moveTo(30, 0);
    ctx.lineTo(18, 16);
    ctx.lineTo(-18, 15);
    ctx.lineTo(-28, 0);
    ctx.lineTo(-18, -15);
    ctx.lineTo(18, -16);
  } else {
    ctx.moveTo(36, 0);
    ctx.lineTo(6, 15);
    ctx.lineTo(-24, 12);
    ctx.lineTo(-16, 0);
    ctx.lineTo(-24, -12);
    ctx.lineTo(6, -15);
  }
  ctx.closePath();
}

function drawOneCar(ctx, car, boost) {
  const hx = Math.cos(car.heading);
  const hy = Math.sin(car.heading);
  const speed = Math.abs(car.speed);
  if (speed > 120) {
    ctx.save();
    ctx.globalAlpha = 0.18;
    ctx.translate(car.x - hx * 16, car.y - hy * 16);
    ctx.rotate(car.heading);
    ctx.scale(boost, boost);
    bodyPath(ctx, car.sprite);
    ctx.fillStyle = car.color;
    ctx.fill();
    ctx.restore();
  }

  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.heading);
  ctx.scale(boost, boost);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 5, 26, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  if (speed > 80) {
    ctx.fillStyle = 'rgba(255, 236, 190, 0.16)';
    ctx.beginPath();
    ctx.moveTo(24, -6);
    ctx.lineTo(100, -22);
    ctx.lineTo(100, 22);
    ctx.lineTo(24, 6);
    ctx.closePath();
    ctx.fill();
  }

  bodyPath(ctx, car.sprite);
  ctx.fillStyle = car.color;
  ctx.fill();
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = '#fffaf0';
  ctx.stroke();

  ctx.fillStyle = '#1c1c1c';
  if (car.sprite === 'ember') {
    ctx.fillRect(-12, -16, 9, 5);
    ctx.fillRect(-12, 11, 9, 5);
    ctx.fillRect(8, -16, 9, 5);
    ctx.fillRect(8, 11, 9, 5);
  } else if (car.sprite === 'skiff') {
    ctx.fillRect(-18, -9, 8, 4);
    ctx.fillRect(-18, 5, 8, 4);
    ctx.fillRect(10, -10, 8, 4);
    ctx.fillRect(10, 6, 8, 4);
  } else {
    ctx.fillRect(-14, -15, 8, 5);
    ctx.fillRect(-14, 10, 8, 5);
    ctx.fillRect(4, -16, 8, 5);
    ctx.fillRect(4, 11, 8, 5);
  }

  ctx.fillStyle = car.cabin;
  if (car.sprite === 'mast') {
    ctx.beginPath();
    ctx.arc(-2, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = GOLD;
    ctx.beginPath();
    ctx.arc(-2, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (car.sprite === 'skiff') {
    ctx.fillRect(-8, -5, 16, 10);
  } else {
    ctx.fillRect(-6, -6, 14, 12);
  }

  ctx.fillStyle = car.accent;
  ctx.beginPath();
  ctx.arc(car.sprite === 'skiff' ? 22 : 16, -7, 3, 0, Math.PI * 2);
  ctx.arc(car.sprite === 'skiff' ? 22 : 16, 7, 3, 0, Math.PI * 2);
  ctx.fill();
  if (car.braking) {
    ctx.fillStyle = '#ff2a2a';
    ctx.fillRect(-24, -8, 5, 4);
    ctx.fillRect(-24, 4, 5, 4);
  }
  ctx.restore();
}

function drawCars(ctx, cars, zoom) {
  const boost = zoom < 1.15 ? Math.min(1.55, 1.2 / zoom) : 1;
  const order = [...cars].sort((a, b) => a.y - b.y);
  for (const car of order) drawTrail(ctx, car);
  for (const car of order) drawOneCar(ctx, car, boost);
}

function drawFlag(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-4, -8, 8, 92);
  const cols = 6;
  const rows = 4;
  const fw = 78;
  const fh = 52;
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#161616' : '#f4f4f4';
      ctx.fillRect(4 + col * (fw / cols), -78 + row * (fh / rows), fw / cols + 0.4, fh / rows + 0.4);
    }
  }
  ctx.restore();
}

function uiScale(w, h) {
  return Math.max(0.78, Math.min(w / 1280, h / 720));
}

function drawHud(ctx, game, w, h) {
  const u = uiScale(w, h);
  const player = game.cars[0];
  const showRace = game.mode === 'race' || game.mode === 'count' || game.mode === 'finish' || game.mode === 'over';
  if (!showRace && game.mode !== 'title') return;

  if (game.mode === 'count' || game.mode === 'race') {
    const lap = lapReadout(player, game.totalLaps);
    const speed = speedReadout(player);
    panel(ctx, 16 * u, 14 * u, 250 * u, 108 * u);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.font = font(20 * u, 700);
    ctx.fillStyle = GOLD;
    ctx.fillText('LAP', 34 * u, 24 * u);
    hero(ctx, lap, 32 * u, 46 * u, 58 * u, CREAM);

    const sw = 290 * u;
    panel(ctx, w - sw - 16 * u, 14 * u, sw, 108 * u);
    ctx.textAlign = 'right';
    ctx.font = font(20 * u, 700);
    ctx.fillStyle = GOLD;
    ctx.fillText('SPEED', w - 34 * u, 24 * u);
    hero(ctx, speed, w - 34 * u, 44 * u, 60 * u, '#ffffff');
    ctx.font = font(18 * u, 700);
    ctx.fillStyle = GOLD;
    ctx.fillText('KM/H', w - 34 * u, 104 * u);

    const time = formatRaceTime(game.mode === 'count' ? 0 : game.raceTime);
    ctx.textAlign = 'center';
    panel(ctx, w / 2 - 110 * u, 16 * u, 220 * u, 52 * u);
    hero(ctx, time, w / 2, 24 * u, 28 * u, CREAM);

    if (game.mode === 'race') {
      const order = [...game.cars].sort((a, b) => b.laps + b.progress - (a.laps + a.progress));
      const place = order.findIndex((car) => car === player);
      panel(ctx, 16 * u, h - 78 * u, 150 * u, 60 * u);
      ctx.textAlign = 'left';
      hero(ctx, placeWord(place), 30 * u, h - 66 * u, 32 * u, GOLD);
    }
  }

  if (player.flood > 0.2 && game.mode === 'race') {
    const width = Math.min(520, w * 0.46);
    const x = (w - width) / 2;
    const y = h - 36 * u;
    roundRect(ctx, x, y - 28 * u, width, 28 * u, 8);
    ctx.fillStyle = 'rgba(5, 10, 16, 0.88)';
    ctx.fill();
    ctx.fillStyle = '#7fd0ff';
    roundRect(ctx, x, y - 28 * u, width * Math.min(1, player.flood / 4), 28 * u, 8);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = font(16 * u, 800);
    ctx.fillStyle = INK;
    ctx.fillText('TAKING WATER', w / 2, y - 14 * u);
  }
}

function drawCountdown(ctx, game, w, h) {
  let label = '';
  if (game.mode === 'count') {
    label = String(Math.max(1, Math.ceil(game.countLeft - 1e-4)));
  } else if (game.goFlash > 0) {
    label = 'GO';
  } else return;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  hero(ctx, label, w / 2, h / 2, label === 'GO' ? 140 : 180, label === 'GO' ? '#b6ff9a' : CREAM);
}

function drawLapFlash(ctx, game, w, h) {
  if (game.lapFlash <= 0 || game.mode !== 'race') return;
  ctx.globalAlpha = Math.min(1, game.lapFlash);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  hero(ctx, game.lapFlashText, w / 2, h * 0.42, 84, GOLD);
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, w, h) {
  const u = uiScale(w, h);
  const cardW = Math.min(w - 48, 820 * u);
  const cardH = 300 * u;
  const x = (w - cardW) / 2;
  const y = h * 0.3;
  roundRect(ctx, x, y, cardW, cardH, 22);
  ctx.fillStyle = 'rgba(5, 8, 14, 0.62)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = GOLD;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  hero(ctx, 'LANTERN DELTA', w / 2, y + 28 * u, 64 * u, CREAM);
  hero(ctx, 'RALLY', w / 2, y + 100 * u, 48 * u, GOLD);
  ctx.font = font(24 * u, 700);
  ctx.fillStyle = '#f0d7a0';
  ctx.fillText('TRIDENT CANAL   ·   3 LAPS', w / 2, y + 168 * u);
  hero(ctx, 'CLICK OR PRESS ENTER', w / 2, y + 214 * u, 28 * u, '#ffffff');
  ctx.font = font(18 * u, 700);
  ctx.fillStyle = CREAM;
  ctx.fillText('WASD DRIVE    MOUSE STEER    SPACE DRIFT', w / 2, y + 258 * u);
}

function drawSettlement(ctx, game, w, h) {
  const result = game.result;
  if (!result) return;
  const u = uiScale(w, h);
  ctx.fillStyle = 'rgba(4, 7, 12, 0.55)';
  ctx.fillRect(0, 0, w, h);
  const cardW = Math.min(w - 40, 880 * u);
  const cardH = Math.min(h - 40, 500 * u);
  const x = (w - cardW) / 2;
  const y = (h - cardH) / 2;
  roundRect(ctx, x, y, cardW, cardH, 24);
  ctx.fillStyle = 'rgba(6, 8, 14, 0.94)';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = result.outcome === 'CLEARED' ? GOLD : '#ff6a4a';
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const tone = result.outcome === 'CLEARED' ? '#ffe08a' : '#ffb2a0';
  hero(ctx, result.outcome, w / 2, y + 24 * u, 86 * u, tone);
  hero(ctx, formatRaceTime(result.time), w / 2, y + 118 * u, 76 * u, '#ffffff');
  ctx.font = font(32 * u, 800);
  ctx.fillStyle = CREAM;
  const best = formatRaceTime(result.bestLap);
  ctx.fillText(`BEST LAP   ${best}`, w / 2, y + 214 * u);
  ctx.fillText(`LAPS   ${result.laps}/${game.totalLaps}`, w / 2, y + 262 * u);
  ctx.fillText(`${placeWord(result.place)} OF ${result.field}`, w / 2, y + 310 * u);
  ctx.font = font(22 * u, 700);
  ctx.fillStyle = GOLD;
  ctx.fillText(result.blurb, w / 2, y + 368 * u);
  hero(ctx, 'CLICK OR PRESS R TO RACE AGAIN', w / 2, y + 420 * u, 26 * u, '#ffffff');
}

function drawVignette(ctx, w, h) {
  const vignette = ctx.createRadialGradient(w / 2, h / 2, h * 0.28, w / 2, h / 2, h * 0.75);
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, w, h);
}

export function drawScene(ctx, game, view) {
  const { w, h, dpr, cam } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#061018';
  ctx.fillRect(0, 0, w, h);
  ctx.setTransform(dpr * cam.zoom, 0, 0, dpr * cam.zoom, -cam.x * cam.zoom * dpr, -cam.y * cam.zoom * dpr);
  drawWater(ctx, game, cam, view);
  drawReeds(ctx, game.track);
  drawRoad(ctx, game.track);
  drawBridges(ctx, game.track);
  drawDrafts(ctx, game.track, game.time);
  drawCheckers(ctx, game.track);
  drawLanterns(ctx, game.track, game.time);
  drawSkids(ctx, game.cars);
  drawCars(ctx, game.cars, cam.zoom);

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const finish = game.track.points[game.track.finishIndex];
  const fx = (finish.x - cam.x) * cam.zoom;
  const fy = (finish.y - cam.y) * cam.zoom;
  if (fx > -160 && fy > -160 && fx < w + 160 && fy < h + 160) {
    const flagScale = cam.zoom > 1.2 ? 1.15 : 1;
    drawFlag(ctx, fx + 96, fy - 118, flagScale);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    hero(ctx, 'FINISH', fx + 104, fy - 18, cam.zoom > 1.2 ? 42 : 30, CREAM);
  }
  drawVignette(ctx, w, h);
  if (game.mode !== 'title') drawHud(ctx, game, w, h);
  if (game.mode === 'title') drawTitle(ctx, w, h);
  drawCountdown(ctx, game, w, h);
  drawLapFlash(ctx, game, w, h);
  if (game.mode === 'finish' || game.mode === 'over') drawSettlement(ctx, game, w, h);
}
