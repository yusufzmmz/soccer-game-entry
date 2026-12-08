// input.js — keyboard and mouse state for the whole game. Movement is WASD or
// the arrow keys, the mouse aims passes and shots, and the action keys are
// single letters so both hands stay where they are:
//   X / click  ground pass      C  through ball     Z  shoot (hold, release)
//   Z (no ball) tackle           Q  switch player   Shift  sprint
//   P pause    M mute            Enter  confirm / continue

export const keys = new Set();
export const mouse = { x: 0, y: 0, down: false, clicked: false };
const pressed = new Set(); // keys that went down this frame (edge triggers)

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', ' '].includes(e.key)) e.preventDefault();
    if (!keys.has(k)) pressed.add(k);
    keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    keys.delete(k);
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) mouse.down = false;
  });
}

// Called once at the end of each frame: clears the one-frame edge triggers.
export function endFrameInput() {
  pressed.clear();
  mouse.clicked = false;
}

export function wasPressed(k) { return pressed.has(k); }
export function isDown(k) { return keys.has(k); }

// Movement vector from the keys, normalised (-1..1 on each axis).
export function moveVector() {
  let x = 0, y = 0;
  if (isDown('a') || isDown('ArrowLeft')) x -= 1;
  if (isDown('d') || isDown('ArrowRight')) x += 1;
  if (isDown('w') || isDown('ArrowUp')) y -= 1;
  if (isDown('s') || isDown('ArrowDown')) y += 1;
  if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
  return { x, y };
}

export function sprintHeld() { return isDown('Shift'); }
export function shootHeld() { return isDown('z'); }
