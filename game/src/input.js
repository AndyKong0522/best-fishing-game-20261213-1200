import { WIDTH, HEIGHT } from './config.js';

export function bindInput(scene, actions) {
  const keys = new Set();
  let mouse = false;
  let dragging = false;
  let origin = 0;
  const pointer = { x: 646, y: 273 };
  const move = event => {
    const rect = scene.getBoundingClientRect();
    pointer.x = (event.clientX - rect.left) * WIDTH / rect.width;
    pointer.y = (event.clientY - rect.top) * HEIGHT / rect.height;
  };
  const map = { Enter: 'enter', KeyL: 'log', KeyB: 'shop', KeyP: 'pause', KeyM: 'mute', Escape: 'close',
    Digit1: 'spot-0', Digit2: 'spot-1', Digit3: 'spot-2' };
  window.addEventListener('keydown', event => {
    if (event.code === 'Space' && event.target.closest('button') && !event.target.matches(':focus-visible')) {
      event.target.blur();
    }
    if ((event.code === 'Space' || event.code === 'Enter') && document.activeElement?.matches('button')) return;
    if (event.code === 'Space') event.preventDefault();
    keys.add(event.code);
    if (event.repeat) return;
    if (event.code === 'Space') actions.press();
    if (event.code === 'KeyR') actions.restart();
    if (map[event.code]) actions.command(map[event.code]);
  });
  window.addEventListener('keyup', event => {
    keys.delete(event.code);
    if (event.code === 'Space') actions.release();
  });
  window.addEventListener('blur', () => {
    keys.clear();
    mouse = false;
    dragging = false;
    actions.cancel();
  });
  scene.addEventListener('pointermove', event => {
    move(event);
    if (mouse && Math.abs(pointer.x - origin) > 18) dragging = true;
  });
  scene.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    move(event);
    mouse = true;
    dragging = false;
    origin = pointer.x;
    scene.setPointerCapture(event.pointerId);
    actions.press(true);
  });
  scene.addEventListener('pointerup', () => {
    mouse = false;
    dragging = false;
    actions.release(true);
  });
  scene.addEventListener('pointercancel', () => {
    mouse = false;
    dragging = false;
    actions.cancel();
  });
  scene.addEventListener('wheel', event => {
    event.preventDefault();
    actions.depth(Math.sign(event.deltaY) * (event.shiftKey ? .7 : .32));
  }, { passive: false });
  return {
    pointer,
    reeling: () => keys.has('Space') || mouse,
    retrieving: () => keys.has('KeyR') || dragging,
    depth: () => Number(keys.has('KeyS')) - Number(keys.has('KeyW')),
  };
}
