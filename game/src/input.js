// Keyboard and mouse state. Each frame the game calls read() once and gets a plain
// input snapshot: the move direction, where the mouse aims, whether the trigger is
// held, and the edge-triggered presses (dash, restart, confirm) that happened
// since the last read. The screenshot autopilot builds the same shape by hand.
import { FIELD } from './config.js';

const MOVE_KEYS = {
  KeyW: [0, -1],
  ArrowUp: [0, -1],
  KeyS: [0, 1],
  ArrowDown: [0, 1],
  KeyA: [-1, 0],
  ArrowLeft: [-1, 0],
  KeyD: [1, 0],
  ArrowRight: [1, 0],
};

export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  const mouse = { x: FIELD.width / 2, y: FIELD.height / 2, down: false };

  function canvasPoint(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * FIELD.width,
      y: ((clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    held.add(event.code);
    pressed.add(event.code);
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
      event.preventDefault();
    }
  });
  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
  });
  window.addEventListener('blur', () => {
    held.clear();
    mouse.down = false;
  });
  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
  });
  canvas.addEventListener('mousedown', (event) => {
    const p = canvasPoint(event.clientX, event.clientY);
    mouse.x = p.x;
    mouse.y = p.y;
    mouse.down = true;
    pressed.add('Mouse');
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  return {
    read() {
      let moveX = 0;
      let moveY = 0;
      for (const code of held) {
        const dir = MOVE_KEYS[code];
        if (dir) {
          moveX += dir[0];
          moveY += dir[1];
        }
      }
      const len = Math.hypot(moveX, moveY);
      if (len > 0) {
        moveX /= len;
        moveY /= len;
      }
      const snapshot = {
        moveX,
        moveY,
        mouseX: mouse.x,
        mouseY: mouse.y,
        mouseDown: mouse.down,
        dashPressed: pressed.has('Space'),
        restartPressed: pressed.has('KeyR'),
        confirmPressed: pressed.has('Space') || pressed.has('Enter') || pressed.has('Mouse'),
      };
      pressed.clear();
      return snapshot;
    },
  };
}

/** A still input snapshot: no movement, no fire, no presses. */
export function idleInput() {
  return {
    moveX: 0,
    moveY: 0,
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2,
    mouseDown: false,
    dashPressed: false,
    restartPressed: false,
    confirmPressed: false,
  };
}
