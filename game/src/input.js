export function makeInput() {
  const keys = new Set();
  const controls = { throttle: false, brake: false, left: false, right: false, drift: false, useItem: false };
  const keyMap = { ArrowUp: 'throttle', w: 'throttle', W: 'throttle', ArrowDown: 'brake', s: 'brake', S: 'brake', ArrowLeft: 'left', a: 'left', A: 'left', ArrowRight: 'right', d: 'right', D: 'right', ' ': 'drift', Shift: 'drift', e: 'useItem', E: 'useItem' };
  const sync = () => Object.keys(controls).forEach((name) => { if (name !== 'useItem') controls[name] = [...keys].some((key) => keyMap[key] === name); });
  const down = (event) => { if (keyMap[event.key]) { event.preventDefault(); keys.add(event.key); sync(); if (keyMap[event.key] === 'useItem') controls.useItem = true; } };
  const up = (event) => { keys.delete(event.key); sync(); };
  window.addEventListener('keydown', down, { passive: false }); window.addEventListener('keyup', up);
  document.querySelectorAll('[data-touch]').forEach((button) => {
    const action = button.dataset.touch;
    const touchMap = { accelerate: 'throttle', brake: 'brake' };
    const control = touchMap[action] || action;
    const set = (event, value) => { event.preventDefault(); controls[control] = value; if (action === 'item' && value) controls.useItem = true; };
    button.addEventListener('pointerdown', (event) => set(event, true));
    button.addEventListener('pointerup', (event) => set(event, false));
    button.addEventListener('pointercancel', (event) => set(event, false));
    button.addEventListener('pointerleave', (event) => set(event, false));
  });
  return { controls, consumeItem: () => { const used = controls.useItem; controls.useItem = false; return used; } };
}
