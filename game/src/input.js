// input.js — keyboard + mouse, normalised into press/release/move events.
// Space, mouse button and touch all mean "the fishing button": hold to
// charge a cast, tap on the ! to hook, hold/release to work the reel.
export function bindInput(canvas, handlers) {
  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 1280, y: ((e.clientY - r.top) / r.height) * 720 };
  };
  canvas.addEventListener('pointermove', (e) => handlers.move(pos(e)));
  canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); handlers.press(pos(e)); });
  window.addEventListener('pointerup', () => handlers.release());
  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault();
    if (!e.repeat) handlers.key(e.code, true);
    handlers.held.add(e.code);
  });
  window.addEventListener('keyup', (e) => {
    handlers.held.delete(e.code);
    if (e.code === 'Space') handlers.release();
  });
}
