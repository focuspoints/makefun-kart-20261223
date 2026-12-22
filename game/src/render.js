import { ITEM_TYPES, KART_COUNT, KART_COLORS, TAU } from './constants.js';
import { drawPickups } from './items.js';
import { drawStartGrid, drawTrack, drawTrackDecor, pointAt } from './track.js';

function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

export function makeRenderer(canvas, miniMap) {
  const ctx = canvas.getContext('2d');
  const mini = miniMap.getContext('2d');
  const view = { scale: 1, ox: 0, oy: 0 };
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(rect.width * dpr); canvas.height = Math.round(rect.height * dpr);
    view.scale = Math.min(canvas.width / 980, canvas.height / 680);
    view.ox = canvas.width / 2; view.oy = canvas.height / 2 + 20 * view.scale;
  };
  window.addEventListener('resize', resize); resize();

  const drawWater = (time) => {
    const gradient = ctx.createRadialGradient(canvas.width * .5, canvas.height * .46, 30, canvas.width * .5, canvas.height * .5, canvas.width * .7);
    gradient.addColorStop(0, '#10394a'); gradient.addColorStop(.5, '#0a2638'); gradient.addColorStop(1, '#061521');
    ctx.fillStyle = gradient; ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.save(); ctx.globalAlpha = .14; ctx.strokeStyle = '#5ae8ff'; ctx.lineWidth = 1;
    for (let y = -canvas.height; y < canvas.height * 2; y += 31) {
      ctx.beginPath();
      for (let x = -canvas.width; x < canvas.width * 1.4; x += 24) ctx.lineTo(x, y + Math.sin(x * .025 + time * .0012 + y) * 3);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawKart = (kart, isPlayer, time) => {
    ctx.save(); ctx.translate(kart.x, kart.y); ctx.rotate(kart.angle + Math.PI / 2);
    const bob = Math.sin(time * .008 + kart.index) * .7;
    ctx.translate(0, bob);
    if (kart.boost > 0) {
      ctx.globalAlpha = .8; ctx.shadowColor = '#5ae8ff'; ctx.shadowBlur = 28; ctx.fillStyle = '#5ae8ff';
      ctx.beginPath(); ctx.moveTo(-7, 19); ctx.lineTo(0, 42 + (Math.sin(time * .03 + kart.index) + 1) * 5); ctx.lineTo(7, 19); ctx.closePath(); ctx.fill();
    }
    ctx.shadowColor = kart.color; ctx.shadowBlur = isPlayer ? 18 : 10;
    ctx.fillStyle = 'rgba(0,0,0,.5)'; roundRect(ctx, -15, -17, 30, 38, 9); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = kart.color; roundRect(ctx, -13, -18, 26, 35, 8); ctx.fill();
    ctx.fillStyle = '#eafcff'; roundRect(ctx, -8, -11, 16, 10, 4); ctx.fill();
    ctx.fillStyle = '#0a2233'; roundRect(ctx, -7, -10, 14, 7, 3); ctx.fill();
    ctx.fillStyle = '#092031'; ctx.fillRect(-16, -8, 5, 13); ctx.fillRect(11, -8, 5, 13);
    ctx.fillStyle = kart.hitFlash > 0 ? '#fff' : '#ffce6a'; ctx.fillRect(-9, 13, 5, 4); ctx.fillRect(4, 13, 5, 4);
    if (kart.shield > 0) { ctx.strokeStyle = '#c98aff'; ctx.lineWidth = 2; ctx.globalAlpha = .65 + Math.sin(time * .01) * .2; ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.stroke(); }
    if (kart.driftCharge > 10) { ctx.fillStyle = kart.driftCharge > 70 ? '#ffb24b' : '#5ae8ff'; ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(-11, 13, 3, 0, TAU); ctx.arc(11, 13, 3, 0, TAU); ctx.fill(); }
    ctx.restore();
    if (isPlayer) {
      ctx.save(); ctx.translate(kart.x, kart.y - 40); ctx.fillStyle = '#ff62bc'; ctx.globalAlpha = .92; ctx.font = '900 9px system-ui'; ctx.textAlign = 'center'; ctx.letterSpacing = '2px'; ctx.fillText('YOU', 0, 0); ctx.restore();
    }
  };

  const drawWorld = (state, time) => {
    ctx.save(); ctx.translate(view.ox, view.oy); ctx.scale(view.scale, view.scale);
    drawTrack(ctx, state.track, time); drawTrackDecor(ctx, state.track, time); drawStartGrid(ctx, state.track, time); drawPickups(ctx, state.pickups, time);
    state.karts.slice().sort((a, b) => a.y - b.y).forEach((kart) => drawKart(kart, kart.index === 0, time));
    ctx.restore();
  };

  const drawMiniMap = (state) => {
    const w = miniMap.width; const h = miniMap.height;
    mini.clearRect(0, 0, w, h); mini.fillStyle = 'rgba(4,18,30,.6)'; mini.fillRect(0, 0, w, h);
    mini.save(); mini.translate(w / 2, h / 2); mini.scale(.15, .15); mini.lineJoin = 'round'; mini.lineCap = 'round';
    mini.beginPath(); state.track.samples.forEach((p, i) => i ? mini.lineTo(p.x, p.y) : mini.moveTo(p.x, p.y)); mini.closePath();
    mini.strokeStyle = '#071a28'; mini.lineWidth = 160; mini.stroke(); mini.strokeStyle = '#7a9ba2'; mini.lineWidth = 122; mini.stroke(); mini.strokeStyle = '#21404b'; mini.lineWidth = 106; mini.stroke(); mini.restore();
    state.karts.forEach((kart) => { const p = pointAt(state.track, kart.progress, 0); const x = w / 2 + p.x * .15; const y = h / 2 + p.y * .15; mini.fillStyle = kart.index === 0 ? '#ff62bc' : '#7fa5b0'; mini.shadowColor = mini.fillStyle; mini.shadowBlur = kart.index === 0 ? 8 : 0; mini.beginPath(); mini.arc(x, y, kart.index === 0 ? 4 : 2.5, 0, TAU); mini.fill(); });
  };

  return { resize, draw: (state, time) => { drawWater(time); drawWorld(state, time); drawMiniMap(state); } };
}
