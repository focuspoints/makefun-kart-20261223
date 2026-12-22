import { ITEM_TYPES } from './constants.js';
import { pointAt } from './track.js';

export function makePickups(track) {
  return [0.09, 0.205, 0.335, 0.46, 0.585, 0.735, 0.87].map((progress, index) => {
    const p = pointAt(track, progress, index % 2 ? -35 : 35);
    return { ...p, progress, index, cooldown: 0 };
  });
}

export function drawPickups(ctx, pickups, time) {
  pickups.forEach((pickup) => {
    if (pickup.cooldown > 0) return;
    const data = ITEM_TYPES[Object.keys(ITEM_TYPES)[pickup.index % 3]];
    const pulse = 1 + Math.sin(time * .006 + pickup.index) * .13;
    ctx.save(); ctx.translate(pickup.x, pickup.y); ctx.rotate(time * .001 + pickup.index);
    ctx.shadowColor = data.color; ctx.shadowBlur = 18;
    ctx.fillStyle = 'rgba(5,20,34,.9)'; ctx.strokeStyle = data.color; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(-12 * pulse, -12 * pulse, 24 * pulse, 24 * pulse, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = data.color; ctx.font = '900 15px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(data.icon, 0, 1);
    ctx.restore();
  });
}
