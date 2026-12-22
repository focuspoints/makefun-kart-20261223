import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildTrack } from '../game/src/track.js';
import { makeKart, shortcutBonus, updatePlayer } from '../game/src/physics.js';

const html = readFileSync(new URL('../game/index.html', import.meta.url), 'utf8');

assert.match(html, /data-touch="accelerate"/, 'touch controls need an accelerator');
assert.match(html, /data-touch="brake"/, 'touch controls need a brake');

const track = buildTrack();
const kart = makeKart(0, track);
const controls = { throttle: true, brake: false, left: false, right: false, drift: false };
for (let frame = 0; frame < 9000 && !kart.finished; frame += 1) {
  updatePlayer(kart, controls, track, 1 / 60, frame * 1000 / 60, () => {});
}
assert.equal(kart.finished, true, 'a steady throttle should be able to complete the race');

assert.ok(shortcutBonus({ progress: 0.5, lane: -52 }, { drift: true }) > 0, 'blue line should grant a drift shortcut');
assert.equal(shortcutBonus({ progress: 0.5, lane: 42 }, { drift: true }), 0, 'shortcut should require the inside line');
assert.equal(shortcutBonus({ progress: 0.5, lane: -52 }, { drift: false }), 0, 'shortcut should require an active drift');

console.log('review regressions: 4/4 checks passed');
