import { ITEM_TYPES, SHORTCUT_BOOST, SHORTCUT_END, SHORTCUT_LANE, SHORTCUT_START, SHORTCUT_WIDTH, TAU, TOTAL_LAPS } from './constants.js';
import { nearestProgress, pointAt } from './track.js';

export function makeKart(index, track) {
  const grid = [
    { progress: 0.985, lane: -38 }, { progress: 0.972, lane: 38 }, { progress: 0.959, lane: -38 },
    { progress: 0.946, lane: 38 }, { progress: 0.933, lane: -38 }, { progress: 0.920, lane: 38 },
  ][index];
  const p = pointAt(track, grid.progress, grid.lane);
  return { index, name: ['YOU', 'MIRA', 'ORBIT', 'KITE', 'SALT', 'VOLT'][index], color: ['#ff62bc', '#5ae8ff', '#ffb24b', '#9c8cff', '#37e3a7', '#ff806e'][index], progress: grid.progress, lap: 0, lane: grid.lane, x: p.x, y: p.y, angle: p.angle, speed: 0, maxSpeed: index === 0 ? 238 : 215 + index * 4, accel: 152, drift: 0, driftCharge: 0, boost: 0, shield: 0, stun: 0, hitFlash: 0, item: index === 0 ? null : index % 2 ? 'pulse' : null, finished: false, finishTime: 0, lapTimes: [], lastLap: 0, routeOffset: 0, aiSeed: index * 17 + 4 };
}

export function shortcutBonus(kart, controls) {
  if (!controls.drift || kart.progress < SHORTCUT_START || kart.progress > SHORTCUT_END) return 0;
  return Math.abs(kart.lane - SHORTCUT_LANE) <= SHORTCUT_WIDTH ? SHORTCUT_BOOST : 0;
}

export function resetRace(track) {
  return Array.from({ length: 6 }, (_, index) => makeKart(index, track));
}

function wrapDistance(a, b) {
  let d = a - b;
  if (d < -0.5) d += 1;
  if (d > 0.5) d -= 1;
  return d;
}

function wrapAngle(angle) {
  return ((angle + Math.PI) % TAU + TAU) % TAU - Math.PI;
}

function updateLap(kart, previousProgress, now, onLap) {
  if (previousProgress > 0.82 && kart.progress < 0.18 && kart.speed > 20) {
    kart.lap += 1;
    kart.lapTimes.push(now - kart.lastLap);
    kart.lastLap = now;
    if (kart.lap >= TOTAL_LAPS) { kart.finished = true; kart.finishTime = now; }
    onLap(kart);
  }
}

export function updatePlayer(kart, controls, track, dt, now, onLap) {
  if (kart.finished) return;
  const previous = kart.progress;
  const throttle = controls.throttle ? 1 : 0;
  const brake = controls.brake ? 1 : 0;
  const steer = (controls.right ? 1 : 0) - (controls.left ? 1 : 0);
  const onRoad = nearestProgress(track, kart.x, kart.y).distance < track.roadWidth * 0.66;
  const surfaceLimit = onRoad ? kart.maxSpeed : kart.maxSpeed * 0.48;
  const boostPower = kart.boost > 0 ? 92 : 0;
  if (kart.stun > 0) kart.stun -= dt;
  if (kart.hitFlash > 0) kart.hitFlash -= dt;
  if (kart.boost > 0) kart.boost -= dt;
  if (kart.stun <= 0) {
    if (throttle) kart.speed += kart.accel * dt;
    else kart.speed -= 62 * dt;
    if (brake) kart.speed -= 180 * dt;
    kart.speed += boostPower * dt;
    kart.speed = Math.max(0, Math.min(surfaceLimit + boostPower, kart.speed));
    const turning = Math.min(1, kart.speed / 125) * (controls.drift ? 1.42 : 1);
    const laneRate = (controls.drift ? 88 : 54) * Math.min(1, kart.speed / 140);
    kart.lane = Math.max(-58, Math.min(58, kart.lane + steer * laneRate * dt));
    const lineAngle = pointAt(track, kart.progress, kart.lane).angle;
    kart.angle += wrapAngle(lineAngle - kart.angle) * Math.min(1, dt * 5.2) + steer * turning * dt * 2.2;
    const grip = controls.drift && Math.abs(steer) ? 0.91 : 0.83;
    kart.x += Math.cos(kart.angle) * kart.speed * dt * 0.54;
    kart.y += Math.sin(kart.angle) * kart.speed * dt * 0.54;
    const nearest = nearestProgress(track, kart.x, kart.y);
    const progressDelta = wrapDistance(nearest.progress, previous);
    if (Math.abs(progressDelta) < 0.035 && kart.speed > 24) {
      kart.progress = (previous + Math.max(progressDelta, 0) * (0.65 + kart.speed / 460) + shortcutBonus(kart, controls) * dt) % 1;
    }
    kart.x = lerp(kart.x, pointAt(track, kart.progress, kart.lane).x, (1 - grip) * dt * 7);
    kart.y = lerp(kart.y, pointAt(track, kart.progress, kart.lane).y, (1 - grip) * dt * 7);
  }
  if (controls.drift && Math.abs(steer) && kart.speed > 80) kart.driftCharge = Math.min(100, kart.driftCharge + dt * 46);
  if (!controls.drift && kart.driftCharge > 16) { kart.boost = 0.65 + kart.driftCharge / 230; kart.driftCharge = 0; }
  if (!controls.drift) kart.driftCharge = Math.max(0, kart.driftCharge - dt * 18);
  updateLap(kart, previous, now, onLap);
}

function lerp(a, b, t) { return a + (b - a) * t; }

export function updateRival(kart, player, track, dt, now, onLap) {
  if (kart.finished) return;
  const previous = kart.progress;
  if (kart.stun > 0) kart.stun -= dt;
  if (kart.hitFlash > 0) kart.hitFlash -= dt;
  const catchup = player && player.progress + player.lap * 1 > kart.progress + kart.lap * 1 ? 0.025 : -0.006;
  const target = kart.index === 1 ? 0.004 : 0.0025;
  const shortcut = kart.index % 3 === 0 && kart.progress > SHORTCUT_START && kart.progress < SHORTCUT_END ? 0.012 : 0;
  kart.speed = Math.min(kart.maxSpeed, kart.speed + dt * 70);
  kart.progress = (kart.progress + dt * (target + shortcut + catchup * dt) * (kart.stun > 0 ? .13 : 1)) % 1;
  const laneWave = Math.sin(now * 0.0012 + kart.aiSeed) * 20;
  const p = pointAt(track, kart.progress, kart.lane + laneWave);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  if (!kart.item && Math.sin(now * .0007 + kart.aiSeed) > .92) kart.item = 'pulse';
  updateLap(kart, previous, now, onLap);
}

export function applyItem(kart, itemType, karts, now, toast) {
  if (!itemType) return false;
  if (itemType === 'pulse') { kart.boost = 1.25; toast('PULSE BOOST · CLEAN AIR'); }
  if (itemType === 'veil') { kart.shield = 4; toast('TIDE VEIL · ONE HIT ABSORBED'); }
  if (itemType === 'arc') {
    let target = null; let best = Infinity;
    karts.forEach((rival) => { if (rival !== kart) { const gap = ((rival.progress - kart.progress + 1) % 1); if (gap > .02 && gap < best) { best = gap; target = rival; } } });
    if (target) { target.stun = 0.85; target.hitFlash = .8; toast(`ARC SHOCK · ${target.name} SPUN`); }
    else toast('ARC SHOCK · NO TARGET');
  }
  kart.item = null;
  return true;
}

export function tryPickup(kart, pickups, now, toast) {
  for (const pickup of pickups) {
    if (pickup.cooldown > 0) { pickup.cooldown -= 1 / 60; continue; }
    if (Math.hypot(kart.x - pickup.x, kart.y - pickup.y) < 42) {
      pickup.cooldown = 5.2;
      if (!kart.item) {
        const types = Object.keys(ITEM_TYPES);
        kart.item = types[(Math.floor(now / 900) + pickup.index) % types.length];
        toast(`${ITEM_TYPES[kart.item].label} ACQUIRED`);
      } else toast('ITEM BOX · SLOT ALREADY FULL');
    }
  }
}

export function resolveCollisions(karts, toast) {
  for (let i = 0; i < karts.length; i += 1) for (let j = i + 1; j < karts.length; j += 1) {
    const a = karts[i]; const b = karts[j];
    if (a.hitFlash > 0 || b.hitFlash > 0) continue;
    if (Math.hypot(a.x - b.x, a.y - b.y) < 28 && Math.abs(a.speed - b.speed) > 18) {
      const hitter = a.speed > b.speed ? a : b; const hit = hitter === a ? b : a;
      if (hit.shield > 0) { hit.shield = 0; toast(`${hit.name} · VEIL BROKE`); }
      else { hit.stun = .62; hit.hitFlash = .9; hit.speed *= .35; if (hit.index === 0) toast('CONTACT · HOLD YOUR LINE'); }
    }
  }
}
