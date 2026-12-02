// input.js — keyboard (arrows / WASD) and mouse steering.
// The mouse steers by its horizontal position over the game and holding the
// mouse button down is the throttle, so the game plays with mouse alone too.

const inputState = {
  up: false,
  down: false,
  left: false,
  right: false,
  mouseSteer: 0,
  mouseActive: false,
  mouseGas: false,
  lastMouseMove: 0
};

let restartCallback = null;

function onRestart(callback) {
  restartCallback = callback;
}

function initInput(canvas) {
  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) !== -1) e.preventDefault();
    setKey(e.code, true);
    if (e.code === 'KeyR' && restartCallback) restartCallback();
  });
  window.addEventListener('keyup', function (e) {
    setKey(e.code, false);
  });
  window.addEventListener('mousemove', function (e) {
    const rect = canvas.getBoundingClientRect();
    inputState.mouseSteer = clamp(((e.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    inputState.mouseActive = true;
    inputState.lastMouseMove = performance.now();
  });
  window.addEventListener('mousedown', function () {
    inputState.mouseGas = true;
  });
  window.addEventListener('mouseup', function () {
    inputState.mouseGas = false;
  });
  // touch: drag sideways to steer, hold to accelerate
  window.addEventListener('touchstart', function (e) {
    inputState.mouseGas = true;
    touchSteer(e, canvas);
  }, { passive: true });
  window.addEventListener('touchmove', function (e) {
    touchSteer(e, canvas);
  }, { passive: true });
  window.addEventListener('touchend', function () {
    inputState.mouseGas = false;
  });
  // a hidden tab must not leave a key stuck down
  window.addEventListener('blur', function () {
    inputState.up = inputState.down = inputState.left = inputState.right = false;
    inputState.mouseGas = false;
  });
}

function touchSteer(e, canvas) {
  if (e.touches.length === 0) return;
  const rect = canvas.getBoundingClientRect();
  inputState.mouseSteer = clamp(((e.touches[0].clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
  inputState.mouseActive = true;
  inputState.lastMouseMove = performance.now();
}

function setKey(code, value) {
  if (code === 'ArrowUp' || code === 'KeyW') inputState.up = value;
  if (code === 'ArrowDown' || code === 'KeyS') inputState.down = value;
  if (code === 'ArrowLeft' || code === 'KeyA') inputState.left = value;
  if (code === 'ArrowRight' || code === 'KeyD') inputState.right = value;
}

function readInput() {
  let steer = 0;
  if (inputState.left) steer -= 1;
  if (inputState.right) steer += 1;
  if (inputState.mouseActive && performance.now() - inputState.lastMouseMove < 4000) {
    steer = clamp(steer + inputState.mouseSteer, -1, 1);
  }
  return {
    steer: clamp(steer, -1, 1),
    accel: inputState.up || inputState.mouseGas,
    brake: inputState.down
  };
}
