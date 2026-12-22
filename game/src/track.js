import { ROAD_WIDTH, SHORTCUT_END, SHORTCUT_LANE, SHORTCUT_START, TAU, TRACK_POINTS } from './constants.js';

function lerp(a, b, t) { return a + (b - a) * t; }
function pointLerp(a, b, t) { return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) }; }
function distance(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }

export function buildTrack() {
  const samples = [];
  const count = TRACK_POINTS.length;
  for (let i = 0; i < count; i += 1) {
    const p0 = TRACK_POINTS[(i - 1 + count) % count];
    const p1 = TRACK_POINTS[i];
    const p2 = TRACK_POINTS[(i + 1) % count];
    const p3 = TRACK_POINTS[(i + 2) % count];
    const steps = 28;
    for (let s = 0; s < steps; s += 1) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const x = 0.5 * ((2 * p1.x) + (-p0.x + p2.x) * t + (2 * p0.x - 5 * p1.x + 4 * p2.x - p3.x) * t2 + (-p0.x + 3 * p1.x - 3 * p2.x + p3.x) * t3);
      const y = 0.5 * ((2 * p1.y) + (-p0.y + p2.y) * t + (2 * p0.y - 5 * p1.y + 4 * p2.y - p3.y) * t2 + (-p0.y + 3 * p1.y - 3 * p2.y + p3.y) * t3);
      samples.push({ x, y, progress: 0 });
    }
  }
  let total = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const next = samples[(i + 1) % samples.length];
    total += distance(samples[i], next);
  }
  let carried = 0;
  for (let i = 0; i < samples.length; i += 1) {
    samples[i].progress = carried / total;
    carried += distance(samples[i], samples[(i + 1) % samples.length]);
  }
  return { samples, totalLength: total, roadWidth: ROAD_WIDTH };
}

export function pointAt(track, progress, lane = 0) {
  const wrapped = ((progress % 1) + 1) % 1;
  const scaled = wrapped * track.samples.length;
  const index = Math.floor(scaled) % track.samples.length;
  const nextIndex = (index + 1) % track.samples.length;
  const t = scaled - Math.floor(scaled);
  const a = track.samples[index];
  const b = track.samples[nextIndex];
  const x = lerp(a.x, b.x, t);
  const y = lerp(a.y, b.y, t);
  const tangent = Math.atan2(b.y - a.y, b.x - a.x);
  return { x: x + Math.cos(tangent + Math.PI / 2) * lane, y: y + Math.sin(tangent + Math.PI / 2) * lane, angle: tangent, progress: wrapped };
}

export function nearestProgress(track, x, y) {
  let best = { progress: 0, distance: Infinity, index: 0 };
  for (let i = 0; i < track.samples.length; i += 2) {
    const p = track.samples[i];
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < best.distance) best = { progress: p.progress, distance: d, index: i };
  }
  return best;
}

export function drawTrack(ctx, track, time) {
  const path = () => {
    ctx.beginPath();
    track.samples.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y));
    ctx.closePath();
  };
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,.55)';
  ctx.shadowBlur = 34;
  ctx.strokeStyle = 'rgba(0,0,0,.58)';
  ctx.lineWidth = track.roadWidth + 40;
  path(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#173344';
  ctx.lineWidth = track.roadWidth + 28;
  path(); ctx.stroke();
  ctx.strokeStyle = '#263f4d';
  ctx.lineWidth = track.roadWidth;
  path(); ctx.stroke();
  ctx.strokeStyle = 'rgba(101,196,207,.2)';
  ctx.lineWidth = track.roadWidth - 7;
  path(); ctx.stroke();
  ctx.setLineDash([14, 20]);
  ctx.lineDashOffset = -time * 0.03;
  ctx.strokeStyle = 'rgba(184,250,246,.42)';
  ctx.lineWidth = 3;
  path(); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(90,232,255,.22)';
  ctx.lineWidth = 3;
  path(); ctx.stroke();
  ctx.restore();
}

export function drawStartGrid(ctx, track, time) {
  const start = pointAt(track, 0.985);
  ctx.save();
  ctx.translate(start.x, start.y);
  ctx.rotate(start.angle);
  for (let row = 0; row < 3; row += 1) {
    for (let lane = -1; lane <= 1; lane += 1) {
      ctx.fillStyle = (row + lane) % 2 === 0 ? 'rgba(236,255,255,.9)' : 'rgba(12,36,50,.8)';
      ctx.fillRect(-row * 22 - 3, lane * 34 - 14, 22, 28);
    }
  }
  ctx.fillStyle = `rgba(90,232,255,${0.15 + Math.sin(time * 0.008) * .05})`;
  ctx.fillRect(16, -82, 8, 164);
  ctx.restore();
}

export function drawTrackDecor(ctx, track, time) {
  const beacons = [0.035, 0.16, 0.285, 0.405, 0.63, 0.79, 0.93];
  beacons.forEach((progress, index) => {
    const p = pointAt(track, progress, index % 2 ? -78 : 78);
    ctx.save(); ctx.translate(p.x, p.y);
    const pulse = 0.65 + Math.sin(time * 0.004 + index) * 0.2;
    ctx.fillStyle = index % 2 ? '#ff62bc' : '#5ae8ff';
    ctx.globalAlpha = pulse;
    ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 0, 4 + pulse * 2, 0, TAU); ctx.fill();
    ctx.restore();
  });
  const shortcut = pointAt(track, (SHORTCUT_START + SHORTCUT_END) / 2, SHORTCUT_LANE);
  ctx.save(); ctx.translate(shortcut.x, shortcut.y); ctx.rotate(shortcut.angle);
  ctx.globalAlpha = 0.82; ctx.strokeStyle = '#9c8cff'; ctx.lineWidth = 4; ctx.setLineDash([7, 8]);
  ctx.beginPath(); ctx.moveTo(-78, 0); ctx.lineTo(78, 0); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = '#c98aff'; ctx.font = '800 10px system-ui'; ctx.textAlign = 'center'; ctx.fillText('BLUE LINE · DRIFT', 0, -11);
  ctx.restore();
}
