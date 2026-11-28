// Keyboard and mouse input: lanes, jump, dash, hide, decoy, menus.
export function createInput() {
  const keys = new Set();
  const pressed = new Set();
  const input = {
    keys,
    pressed,
    laneDir: 0,
    jump: false,
    dash: false,
    hide: false,
    decoy: false,
    confirm: false,
    restart: false,
    clicked: null,
    consume(name) {
      const hit = pressed.has(name);
      if (hit) pressed.delete(name);
      return hit;
    },
  };
  const codeToName = {
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    Space: 'jump',
    ShiftLeft: 'dash', ShiftRight: 'dash',
    KeyE: 'hide',
    KeyQ: 'decoy',
    Enter: 'confirm',
    KeyR: 'restart',
    Escape: 'escape',
  };
  window.addEventListener('keydown', (e) => {
    const name = codeToName[e.code];
    if (!name) return;
    if (name === 'jump' || name === 'up' || name === 'down') e.preventDefault();
    if (!keys.has(name)) pressed.add(name);
    keys.add(name);
  });
  window.addEventListener('keyup', (e) => {
    const name = codeToName[e.code];
    if (name) keys.delete(name);
  });
  window.addEventListener('mousedown', (e) => {
    input.clicked = { x: e.clientX, y: e.clientY };
    pressed.add('click');
  });
  window.addEventListener('blur', () => { keys.clear(); });
  input.poll = function () {
    input.laneDir = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
    input.jump = pressed.has('jump') || pressed.has('up');
    input.dash = pressed.has('dash');
    input.hide = pressed.has('hide');
    input.decoy = pressed.has('decoy');
    input.confirm = pressed.has('confirm') || pressed.has('click');
    input.restart = pressed.has('restart');
    pressed.clear();
  };
  return input;
}
