// Keyboard + mouse, both first-class: WASD/arrows drive, SHIFT drifts,
// SPACE fires the item; holding the mouse is gas and the pointer's
// offset from screen centre steers, right-click fires the item.
export function createInput(canvas) {
  const keys = new Set();
  const input = {
    steer: 0, gas: false, brake: false, drift: false,
    itemPressed: false, pausePressed: false, restartPressed: false,
    mouseDown: false, mouseX: 0, mouseY: 0, clicks: [],
  };
  addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
    if (e.repeat) return;
    keys.add(e.code);
    if (e.code === 'Space' || e.code === 'KeyE') input.itemPressed = true;
    if (e.code === 'KeyP' || e.code === 'Escape') input.pausePressed = true;
    if (e.code === 'KeyR' || e.code === 'Enter') input.restartPressed = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.code));
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) / r.width * 1280;
    input.mouseY = (e.clientY - r.top) / r.height * 720;
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button === 2) { input.itemPressed = true; return; }
    input.mouseDown = true;
    input.clicks.push({ x: input.mouseX, y: input.mouseY });
  });
  addEventListener('pointerup', () => { input.mouseDown = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  input.poll = function poll() {
    let steer = 0;
    if (keys.has('KeyA') || keys.has('ArrowLeft')) steer -= 1;
    if (keys.has('KeyD') || keys.has('ArrowRight')) steer += 1;
    input.gas = keys.has('KeyW') || keys.has('ArrowUp');
    input.brake = keys.has('KeyS') || keys.has('ArrowDown');
    input.drift = keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK');
    if (input.mouseDown) {
      input.gas = true;
      const off = (input.mouseX - 640) / 420;
      if (Math.abs(off) > 0.08) steer = Math.max(-1, Math.min(1, off));
    }
    input.steer = steer;
    const pressed = {
      item: input.itemPressed, pause: input.pausePressed,
      restart: input.restartPressed, clicks: input.clicks.splice(0),
    };
    input.itemPressed = input.pausePressed = input.restartPressed = false;
    return pressed;
  };
  return input;
}
