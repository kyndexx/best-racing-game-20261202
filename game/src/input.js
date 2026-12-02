// Keyboard and mouse for Lantern Delta Rally.

const DRIVE = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  KeyA: 'left',
  KeyD: 'right',
  KeyW: 'up',
  KeyS: 'down',
  Space: 'drift',
};

export function attachInput(canvas) {
  const input = {
    held: { left: false, right: false, up: false, down: false, drift: false },
    mouse: { x: 0, y: 0, left: false, right: false, live: false },
    click: false,
    start: false,
    restart: false,
  };

  const point = (event) => {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
    input.mouse.live = true;
  };

  window.addEventListener('keydown', (event) => {
    const drive = DRIVE[event.code];
    if (drive) {
      input.held[drive] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter' || event.code === 'Space') {
      input.start = true;
      event.preventDefault();
    }
    if (event.code === 'KeyR') {
      input.restart = true;
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    const drive = DRIVE[event.code];
    if (drive) input.held[drive] = false;
  });

  window.addEventListener('blur', () => {
    input.held.left = false;
    input.held.right = false;
    input.held.up = false;
    input.held.down = false;
    input.held.drift = false;
    input.mouse.left = false;
    input.mouse.right = false;
  });

  canvas.addEventListener('mousemove', point);
  canvas.addEventListener('mousedown', (event) => {
    point(event);
    if (event.button === 0) {
      input.mouse.left = true;
      input.click = true;
    }
    if (event.button === 2) input.mouse.right = true;
  });
  window.addEventListener('mouseup', (event) => {
    if (event.button === 0) input.mouse.left = false;
    if (event.button === 2) input.mouse.right = false;
  });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  return input;
}

export function takePresses(input) {
  const presses = { click: input.click, start: input.start, restart: input.restart };
  input.click = false;
  input.start = false;
  input.restart = false;
  return presses;
}
