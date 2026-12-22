import { ITEM_TYPES, TOTAL_LAPS } from './constants.js';
import { enableAudio, sounds } from './audio.js';
import { makeInput } from './input.js';
import { makePickups } from './items.js';
import { applyItem, resetRace, resolveCollisions, tryPickup, updatePlayer, updateRival } from './physics.js';
import { opponentCallout, sortStandings } from './opponents.js';
import { makeRenderer } from './render.js';
import { buildTrack, pointAt } from './track.js';

const canvas = document.querySelector('#raceCanvas');
const miniMap = document.querySelector('#miniMap');
const titlePanel = document.querySelector('#titlePanel');
const finishPanel = document.querySelector('#finishPanel');
const countdown = document.querySelector('#countdown');
const startButton = document.querySelector('#startButton');
const restartButton = document.querySelector('#restartButton');
const input = makeInput();
const renderer = makeRenderer(canvas, miniMap);
const track = buildTrack();
const player = { controls: input.controls };
const state = { track, karts: resetRace(track), pickups: makePickups(track), started: false, running: false, finished: false, countdown: 0, raceTime: 0, startAt: 0, bestLap: null, toastUntil: 0, shotMode: new URLSearchParams(location.search).get('shot') || null };
const $ = (selector) => document.querySelector(selector);

function formatTime(milliseconds) { const seconds = Math.max(0, milliseconds) / 1000; return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${(seconds % 60).toFixed(2).padStart(5, '0')}`; }
function toast(message) { const node = $('#toast'); node.textContent = message; node.classList.add('show'); state.toastUntil = performance.now() + 2200; }
function setStatus(text) { $('#raceStatus').textContent = text; }
function resetState() { state.karts = resetRace(track); state.pickups = makePickups(track); state.started = false; state.running = false; state.finished = false; state.countdown = 3.2; state.raceTime = 0; state.startAt = 0; state.bestLap = null; finishPanel.classList.add('hidden'); titlePanel.classList.remove('hidden'); setStatus('GRID READY'); updateHud(); }
function setShotScene() {
  if (state.shotMode === 'play') { titlePanel.classList.add('hidden'); input.controls.throttle = true; state.started = true; state.running = true; state.countdown = 0; state.startAt = performance.now() - 47000; state.raceTime = 47000; state.karts.forEach((kart, index) => { kart.progress = (0.19 + index * .06) % 1; kart.lap = index === 0 ? 1 : 0; kart.speed = 140 + index * 9; const p = pointAt(track, kart.progress, kart.lane); kart.x = p.x; kart.y = p.y; kart.angle = p.angle; kart.item = index === 0 ? 'pulse' : index === 2 ? 'arc' : null; }); toast('BLUE LINE SHORTCUT · 0.8s SAVED'); }
  if (state.shotMode === 'end') { titlePanel.classList.add('hidden'); state.started = true; state.running = false; state.finished = true; state.raceTime = 84216; state.bestLap = 27130; state.karts.forEach((kart, index) => { kart.lap = TOTAL_LAPS; kart.progress = (0.75 - index * .025 + 1) % 1; kart.speed = 0; const p = pointAt(track, kart.progress, kart.lane); kart.x = p.x; kart.y = p.y; kart.angle = p.angle; kart.finished = true; }); showFinish(); }
}
function startRace() { enableAudio(); titlePanel.classList.add('hidden'); finishPanel.classList.add('hidden'); state.started = true; state.running = false; state.finished = false; state.countdown = 3.2; state.startAt = performance.now(); state.raceTime = 0; setStatus('COUNTDOWN'); sounds.countdown(); }
function showFinish() { finishPanel.classList.remove('hidden'); $('#finishTitle').textContent = state.karts[0].finished && sortStandings(state.karts)[0] === state.karts[0] ? 'LINE HELD' : 'FLAG DOWN'; const place = sortStandings(state.karts).indexOf(state.karts[0]) + 1; $('#finishPosition').textContent = `${place}${place === 1 ? 'ST' : place === 2 ? 'ND' : place === 3 ? 'RD' : 'TH'}`; $('#finishTime').textContent = formatTime(state.raceTime); $('#finishLap').textContent = formatTime(state.bestLap || 0); setStatus('FINISH'); sounds.finish(); }
function onLap(kart) { if (kart.index !== 0) return; if (kart.lap >= TOTAL_LAPS) { state.finished = true; state.running = false; state.bestLap = Math.min(...kart.lapTimes); showFinish(); } else { state.bestLap = kart.lapTimes.length ? Math.min(...kart.lapTimes) : null; toast(`LAP ${kart.lap + 1} · FIND THE CLEAN LINE`); sounds.boost(); } }
function updateHud() { const kart = state.karts[0]; const standings = sortStandings(state.karts); const position = standings.indexOf(kart) + 1; $('#lapValue').textContent = `${Math.min(TOTAL_LAPS, kart.lap + 1)} / ${TOTAL_LAPS}`; $('#lapBar u').style.width = `${Math.min(100, ((kart.lap + kart.progress) / TOTAL_LAPS) * 100)}%`; $('#positionValue').textContent = position; $('#speedValue').textContent = String(Math.round(kart.speed * .74)).padStart(3, '0'); $('#boostValue').textContent = `${Math.round(kart.driftCharge)}%`; $('#boostBar').style.width = `${kart.driftCharge}%`; $('#timeValue').textContent = formatTime(state.raceTime); $('#bestValue').textContent = `BEST LAP · ${state.bestLap ? formatTime(state.bestLap) : '—'}`; const item = kart.item ? ITEM_TYPES[kart.item] : null; $('#itemIcon').textContent = item?.icon || '—'; $('#itemName').textContent = item?.label || 'EMPTY'; $('#itemHint').textContent = item?.hint || 'Drive through a prism'; }

startButton.addEventListener('click', startRace); restartButton.addEventListener('click', () => { resetState(); startRace(); });
setShotScene();
let previous = performance.now();
function frame(now) {
  const dt = Math.min(.034, (now - previous) / 1000); previous = now;
  if (state.started && !state.finished) {
    if (state.countdown > 0) {
      state.countdown -= dt; const number = Math.ceil(state.countdown); countdown.textContent = number > 0 ? number : 'GO'; if (number > 0 && Math.floor((state.countdown + dt) * 2) !== Math.floor(state.countdown * 2)) sounds.countdown(); if (state.countdown <= 0) { countdown.textContent = ''; state.running = true; state.startAt = now; setStatus('RACING'); toast('GREEN LIGHT · HOLD YOUR LINE'); }
    } else if (state.running) {
      state.raceTime = now - state.startAt; const kart = state.karts[0];
      updatePlayer(kart, input.controls, track, dt, now, onLap);
      if (input.consumeItem()) { if (kart.item) { const used = kart.item; applyItem(kart, used, state.karts, now, toast); if (used === 'pulse') sounds.boost(); else if (used === 'arc') sounds.shock(); else sounds.pickup(); } }
      state.karts.slice(1).forEach((rival) => updateRival(rival, kart, track, dt, now, onLap));
      tryPickup(kart, state.pickups, now, (message) => { toast(message); sounds.pickup(); });
      resolveCollisions(state.karts, toast);
      if (now > state.toastUntil) $('#toast').classList.remove('show');
      if (Math.floor(state.raceTime / 6200) !== Math.floor((state.raceTime - dt * 1000) / 6200)) toast(opponentCallout(state.karts, kart));
    }
  }
  renderer.draw(state, now); updateHud(); requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
