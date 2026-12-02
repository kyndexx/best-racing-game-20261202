// Trident Canal: a closed three-harbor causeway through night water.
import { mulberry32 } from './math.js';

const SCALE = 1;

function pushLine(pts, x0, y0, x1, y1, steps) {
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    pts.push({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
  }
}

function pushArc(pts, cx, cy, radius, a0, a1, steps) {
  const sweep = a1 - a0;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + sweep * (i / steps);
    pts.push({ x: cx + Math.cos(a) * radius, y: cy + Math.sin(a) * radius });
  }
}

function dedupe(pts, minDist) {
  const out = [];
  for (const p of pts) {
    const last = out[out.length - 1];
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) >= minDist) out.push({ x: p.x, y: p.y });
  }
  if (out.length > 2) {
    const a = out[0];
    const b = out[out.length - 1];
    if (Math.hypot(a.x - b.x, a.y - b.y) < minDist) out.pop();
  }
  return out;
}

function chaikin(pts, iterations) {
  let current = pts;
  for (let k = 0; k < iterations; k++) {
    const next = [];
    const n = current.length;
    for (let i = 0; i < n; i++) {
      const a = current[i];
      const b = current[(i + 1) % n];
      next.push({ x: a.x * 0.75 + b.x * 0.25, y: a.y * 0.75 + b.y * 0.25 });
      next.push({ x: a.x * 0.25 + b.x * 0.75, y: a.y * 0.25 + b.y * 0.75 });
    }
    current = next;
  }
  return current;
}

function resampleClosed(pts, spacing) {
  const n = pts.length;
  const out = [{ x: pts[0].x, y: pts[0].y }];
  let acc = 0;
  for (let s = 0; s < n; s++) {
    const a = pts[s];
    const b = pts[(s + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen < 1e-6) continue;
    let traveled = 0;
    while (traveled < segLen - 1e-8) {
      const need = spacing - acc;
      const left = segLen - traveled;
      if (left + 1e-8 >= need) {
        const u = (traveled + need) / segLen;
        const x = a.x + dx * u;
        const y = a.y + dy * u;
        if (out.length > 12 && Math.hypot(x - out[0].x, y - out[0].y) < spacing * 0.65 && s > n * 0.55) {
          return out;
        }
        out.push({ x, y });
        traveled += need;
        acc = 0;
      } else {
        acc += left;
        traveled = segLen;
      }
    }
  }
  if (out.length > 2) {
    const last = out[out.length - 1];
    if (Math.hypot(last.x - out[0].x, last.y - out[0].y) < spacing * 0.65) out.pop();
  }
  return out;
}

function rawCenterline() {
  const mid = 640;
  const gap = 390;
  const lx = mid - gap;
  const rx = mid + gap;
  const radius = 78;
  const bulbY = 168;
  const railBottom = 312;
  const valleyY = 348;
  const stemTop = 470;
  const baseY = 552;
  const stemL = mid - 130;
  const stemR = mid + 130;
  const pts = [];

  pushLine(pts, stemL, baseY - 16, stemL, stemTop + 24, 4);
  pts.push({ x: stemL - 90, y: stemTop + 18 });
  pts.push({ x: lx - radius + 8, y: stemTop + 6 });
  pushLine(pts, lx - radius, stemTop - 8, lx - radius, bulbY, 10);
  pushArc(pts, lx, bulbY, radius, Math.PI, Math.PI * 2, 14);
  pushLine(pts, lx + radius, bulbY, lx + radius, railBottom, 7);
  pts.push({ x: lx + radius + 48, y: railBottom + 18 });
  pts.push({ x: mid - radius - 36, y: railBottom + 8 });
  pushLine(pts, mid - radius, railBottom - 20, mid - radius, bulbY + 8, 8);
  pushArc(pts, mid, bulbY - 22, radius, Math.PI, Math.PI * 2, 14);
  pushLine(pts, mid + radius, bulbY - 10, mid + radius, railBottom - 20, 7);
  pts.push({ x: mid + radius + 40, y: railBottom + 6 });
  pts.push({ x: rx - radius - 28, y: railBottom + 20 });
  pushLine(pts, rx - radius, valleyY - 6, rx - radius, bulbY, 8);
  pushArc(pts, rx, bulbY, radius, Math.PI, Math.PI * 2, 14);
  pushLine(pts, rx + radius, bulbY, rx + radius, stemTop - 8, 10);
  pts.push({ x: rx + radius - 8, y: stemTop + 6 });
  pts.push({ x: stemR + 90, y: stemTop + 18 });
  pushLine(pts, stemR, stemTop + 24, stemR, baseY - 16, 4);
  pts.push({ x: stemR - 16, y: baseY + 10 });
  pushLine(pts, stemR - 40, baseY + 16, stemL + 40, baseY + 16, 14);
  pts.push({ x: stemL + 10, y: baseY - 8 });

  return pts;
}

function findTips(points, halfWidth) {
  const n = points.length;
  const local = [];
  for (let i = 0; i < n; i++) {
    const y = points[i].y;
    let lowest = true;
    for (let k = 1; k <= 10; k++) {
      if (points[(i + k) % n].y + 0.8 < y || points[(i - k + n) % n].y + 0.8 < y) {
        lowest = false;
        break;
      }
    }
    if (lowest) local.push(i);
  }
  local.sort((a, b) => points[a].y - points[b].y);
  const chosen = [];
  for (const index of local) {
    if (chosen.every((other) => Math.abs(points[other].x - points[index].x) > 150)) chosen.push(index);
    if (chosen.length === 3) break;
  }
  chosen.sort((a, b) => points[a].x - points[b].x);
  return chosen.map((index) => {
    const p = points[index];
    return {
      index,
      x: p.x,
      y: p.y - halfWidth - 36,
      roadX: p.x,
      roadY: p.y,
    };
  });
}

function findFinish(points) {
  let maxY = -Infinity;
  for (const p of points) if (p.y > maxY) maxY = p.y;
  let best = 0;
  let bestScore = Infinity;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    if (p.y < maxY - 18) continue;
    const headingLeft = Math.abs(Math.abs(p.heading) - Math.PI);
    const score = headingLeft * 240 + (maxY - p.y);
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

function markBridges(points) {
  let minX = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let minY = Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  for (const p of points) {
    const mouth = p.y > maxY - 78;
    const leftSpan = p.x < minX + 78 && p.y > minY + 150 && p.y < minY + 340;
    const rightSpan = p.x > maxX - 78 && p.y > minY + 150 && p.y < minY + 360;
    p.bridge = mouth || leftSpan || rightSpan;
  }
}

function buildLanterns(points, halfWidth, finishIndex) {
  const lamps = [];
  const n = points.length;
  for (let i = 0; i < n; i += 15) {
    const along = (i - finishIndex + n) % n;
    if (along < 18 || along > n - 18) continue;
    const p = points[i];
    const side = (i / 15) % 2 === 0 ? 1 : -1;
    const reach = halfWidth + 20;
    const hue = (i / 15) % 3 === 0 ? '#ffb020' : (i / 15) % 3 === 1 ? '#ff6236' : '#ffd56a';
    lamps.push({
      x: p.x + p.nx * reach * side,
      y: p.y + p.ny * reach * side,
      hue,
      phase: i * 0.31,
    });
  }
  return lamps;
}

function buildDrafts(points, finishIndex) {
  const n = points.length;
  return [0.2, 0.48, 0.73].map((frac) => {
    const index = (finishIndex + Math.round(frac * n)) % n;
    const p = points[index];
    return { x: p.x, y: p.y, index };
  });
}

function scatterDressing(track, seed) {
  const rand = mulberry32(seed + 17);
  const reeds = [];
  const b = track.bounds;
  for (let i = 0; i < 70; i++) {
    const x = b.minX + rand() * (b.maxX - b.minX);
    const y = b.minY + rand() * (b.maxY - b.minY);
    const near = nearestOnTrack(track, x, y, null);
    if (near.dist > track.halfWidth + 34 && near.dist < track.halfWidth + 130) {
      reeds.push({
        x,
        y,
        lean: rand() * Math.PI,
        tall: 8 + rand() * 16,
      });
    }
  }
  const sparkles = [];
  for (let i = 0; i < 40; i++) {
    sparkles.push({
      x: b.minX + rand() * (b.maxX - b.minX),
      y: b.minY + rand() * (b.maxY - b.minY),
      phase: rand() * Math.PI * 2,
    });
  }
  return { reeds, sparkles };
}

export function nearestOnTrack(track, x, y, hint) {
  const points = track.points;
  const n = points.length;
  let best = 0;
  let bestD = Infinity;
  const consider = (index) => {
    const p = points[index];
    const dx = p.x - x;
    const dy = p.y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = index;
    }
  };
  if (hint != null) {
    const window = 46;
    for (let k = -window; k <= window; k++) consider((hint + k + n) % n);
    if (bestD <= (track.halfWidth * 3.2) ** 2) {
      return { index: best, dist: Math.sqrt(bestD), point: points[best] };
    }
    bestD = Infinity;
  }
  for (let i = 0; i < n; i++) consider(i);
  return { index: best, dist: Math.sqrt(bestD), point: points[best] };
}

export function buildTrack(seed = 1) {
  const smooth = chaikin(dedupe(rawCenterline(), 3), 4);
  for (const p of smooth) {
    p.x *= SCALE;
    p.y *= SCALE;
  }
  const points = resampleClosed(smooth, 9);
  const n = points.length;
  let length = 0;
  for (let i = 0; i < n; i++) {
    const a = points[i];
    const b = points[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    a.heading = Math.atan2(dy, dx);
    a.seg = Math.hypot(dx, dy) || 0.0001;
    length += a.seg;
  }
  for (let i = 0; i < n; i++) {
    const prev = points[(i - 1 + n) % n];
    const next = points[(i + 1) % n];
    const heading = Math.atan2(next.y - prev.y, next.x - prev.x);
    points[i].heading = heading;
    points[i].nx = Math.cos(heading + Math.PI / 2);
    points[i].ny = Math.sin(heading + Math.PI / 2);
  }
  for (let i = 0; i < n; i++) {
    let delta = points[(i + 1) % n].heading - points[i].heading;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    points[i].curve = Math.abs(delta);
  }
  const halfWidth = 48;
  const finishIndex = findFinish(points);
  markBridges(points);
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const margin = halfWidth + 56;
  const track = {
    points,
    count: n,
    length,
    halfWidth,
    finishIndex,
    tips: findTips(points, halfWidth),
    lanterns: [],
    drafts: [],
    reeds: [],
    sparkles: [],
    bounds: {
      minX: minX - margin,
      minY: minY - margin,
      maxX: maxX + margin,
      maxY: maxY + margin,
      w: maxX - minX + margin * 2,
      h: maxY - minY + margin * 2,
    },
  };
  track.lanterns = buildLanterns(points, halfWidth, finishIndex);
  track.drafts = buildDrafts(points, finishIndex);
  const dress = scatterDressing(track, seed);
  track.reeds = dress.reeds;
  track.sparkles = dress.sparkles;
  return track;
}

export function walkForward(track, index, distance) {
  const n = track.count;
  let left = distance;
  let i = index;
  let guard = 0;
  while (left > 0 && guard < n + 2) {
    const seg = track.points[i].seg;
    if (left <= seg) return i;
    left -= seg;
    i = (i + 1) % n;
    guard++;
  }
  return i;
}
