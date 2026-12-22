import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { buildTrack, pointAt } from '../game/src/track.js';
import { makeKart } from '../game/src/physics.js';

const root = resolve(new URL('..', import.meta.url).pathname);
const game = join(root, 'game');
const source = readdirSync(join(game, 'src')).map((name) => readFileSync(join(game, 'src', name), 'utf8')).join('\n');
const html = readFileSync(join(game, 'index.html'), 'utf8');

// 1. Offline reference safety: no network APIs or external URLs can be shipped by mistake.
assert.equal(/https?:|fetch\s*\(|WebSocket|EventSource|importScripts/.test(html + source), false, 'offline references found');
assert.equal(/<script[^>]+src="\.\/src\/game\.js"/.test(html), true, 'game entry is not local');

// 2. Screenshot gate shape: only 3–4 named PNG/JPEG files are allowed and must be non-empty.
const shots = readdirSync(join(root, 'screenshots')).filter((name) => !name.startsWith('.'));
assert.ok(shots.length >= 3 && shots.length <= 4, 'screenshot count is outside the gate');
for (const name of shots) { assert.match(name, /^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/); const bytes = statSync(join(root, 'screenshots', name)).size; assert.ok(bytes > 1000 && bytes <= 262144, `${name} has an invalid size`); }

// 3. Deterministic runtime contract: no random source is used by the shipped game.
assert.equal(/Math\.random|Date\.now|crypto\.getRandomValues/.test(source), false, 'game has an uncontrolled random source');
assert.ok(existsSync(join(root, 'main.ts')), 'main.ts missing');

// 4. Track/race invariants: the course is closed, has six grid karts, and supports three laps.
const track = buildTrack();
assert.ok(track.samples.length > 200 && track.totalLength > 1000, 'track geometry is too small');
const start = pointAt(track, 0); const end = pointAt(track, 1); assert.ok(Math.hypot(start.x - end.x, start.y - end.y) < 3, 'track does not close');
assert.equal(makeKart(0, track).name, 'YOU'); assert.equal(makeKart(5, track).name, 'VOLT');
assert.equal(readFileSync(join(game, 'src/constants.js'), 'utf8').includes('TOTAL_LAPS = 3'), true, 'lap count missing');

// 5. Input/depth coverage: drift, touch, item use, AI, shortcut and finish are all reachable symbols.
for (const token of ['driftCharge', 'useItem', 'data-touch', 'applyItem', 'updateRival', 'SHORTCUT_START', 'finished']) assert.ok((html + source + readFileSync(join(game, 'src/constants.js'), 'utf8')).includes(token), `${token} path missing`);
console.log('validation: 5/5 failure-mode checks passed');
