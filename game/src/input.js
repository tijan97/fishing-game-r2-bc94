// input.js — mouse and keyboard, translated into three verbs the game
// understands: press (begin), hold (reeling), release (let go). Plus keys
// for spots, shop and restart. Coordinates arrive in canvas space.

export function attachInput(canvas, handlers) {
  const held = { down: false };

  function toCanvas(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (canvas.width / rect.width),
      y: (event.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  canvas.addEventListener('pointerdown', (event) => {
    const p = toCanvas(event);
    held.down = true;
    handlers.press(p.x, p.y);
  });
  window.addEventListener('pointerup', () => {
    if (!held.down) return;
    held.down = false;
    handlers.release();
  });
  canvas.addEventListener('pointermove', (event) => {
    const p = toCanvas(event);
    handlers.move(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (!held.down) {
        held.down = true;
        handlers.press(-1, -1);
      }
    } else {
      handlers.key(key);
    }
  });
  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if ((key === ' ' || key === 'enter') && held.down) {
      held.down = false;
      handlers.release();
    }
  });

  return held;
}
