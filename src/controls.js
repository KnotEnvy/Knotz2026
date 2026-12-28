export const DIRECTIONS = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
};
const KEYS = { ...DIRECTIONS, Space: 'fire', KeyZ: 'fire', ShiftLeft: 'focus', ShiftRight: 'focus', KeyX: 'bomb', KeyC: 'roll' };
const SHOTS = ['bomb', 'roll'];
const BUTTONS = { 0: 'accept', 1: 'back', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const DEAD = 0.18;

export class Controls {
  constructor(canvas, toField) {
    this.canvas = canvas;
    this.toField = toField;
    this.held = new Set();
    this.shots = new Set();
    this.touch = new Set();
    this.buttons = new Set();
    this.pad = { x: 0, y: 0, down: new Set() };
    this._down = new Set();
    this._pressed = [];
    this._input = {
      start: false,
      pause: false,
      left: false,
      right: false,
      up: false,
      down: false,
      fire: false,
      focus: false,
      bomb: false,
      roll: false,
      moveX: 0,
      moveY: 0,
      pointerActive: false,
      pointerX: 270,
      pointerY: 700,
    };
    this.pointer = null;
    this.aim = { x: 270, y: 700 };
    this.fresh = false;
    this.listen();
  }

  listen() {
    const { canvas } = this;
    canvas.addEventListener('pointerdown', event => {
      if (!this.live?.()) return;
      event.preventDefault();
      canvas.setPointerCapture(event.pointerId);
      canvas.focus({ preventScroll: true });
      this.fresh = true;
      this.pointer = {
        id: event.pointerId,
        touch: event.pointerType === 'touch',
      };
      this.anchor(event);
    });
    canvas.addEventListener('pointermove', event => {
      if (event.pointerId === this.pointer?.id) this.track(event);
    });
    for (const type of ['pointerup', 'pointercancel'])
      canvas.addEventListener(type, event => {
        if (event.pointerId === this.pointer?.id) this.pointer = null;
      });
    canvas.addEventListener('contextmenu', event => event.preventDefault());
  }

  anchor(at = this.pointer?.at) {
    if (!this.pointer) return;
    const { x, y } = this.player();
    Object.assign(this.pointer, { from: this.toField(at.clientX, at.clientY), x, y });
    this.track(at);
  }

  track(event) {
    const { x, y } = this.toField(event.clientX, event.clientY), p = this.pointer;
    p.at = { clientX: event.clientX, clientY: event.clientY };
    this.aim = p.touch ? { x: p.x + x - p.from.x, y: p.y + y - p.from.y } : { x: Math.max(0, Math.min(540, x)), y: Math.max(0, Math.min(900, y)) };
  }

  button(node, action) {
    const release = event => {
      event.preventDefault();
      this.touch.delete(action);
    };
    node.addEventListener('pointerdown', event => {
      event.preventDefault();
      node.setPointerCapture(event.pointerId);
      if (SHOTS.includes(action)) this.shots.add(action);
      this.touch.add(action);
    });
    node.addEventListener('pointerup', release);
    node.addEventListener('pointercancel', release);
  }

  keydown(event) {
    const action = KEYS[event.code];
    if (!event.repeat && (action === 'fire' || event.code === 'Enter')) this.fresh = true;
    if (!action) return false;
    if (SHOTS.includes(action) && !this.held.has(event.code)) this.shots.add(action);
    this.held.add(event.code);
    return true;
  }

  keyup(event) {
    this.held.delete(event.code);
  }

  poll() {
    const pads = navigator.getGamepads?.(), pad = this.pad, pressed = this._pressed;
    pressed.length = 0;
    let found = null;
    if (pads) {
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i];
        if (p && p.connected !== false) {
          found = p;
          break;
        }
      }
    }
    if (!found) {
      pad.x = pad.y = 0;
      if (pad.down.size) pad.down.clear();
      this.stick = null;
      return pressed;
    }
    if (found.index !== this.index) {
      this.index = found.index;
      pad.down.clear();
      this.stick = null;
    }
    const x = Number(found.axes?.[0]) || 0, y = Number(found.axes?.[1]) || 0, reach = Math.hypot(x, y),
      strength = Math.min(1, Math.max(0, (reach - DEAD) / (1 - DEAD)));
    pad.x = reach ? (x / reach) * strength : 0;
    pad.y = reach ? (y / reach) * strength : 0;
    const down = this._down, prev = pad.down;
    down.clear();
    const btns = found.buttons;
    for (let i = 0; i < btns.length; i++) {
      if (btns[i]?.pressed) {
        down.add(i);
        if (!prev.has(i)) {
          if (i === 0 || i === 7) this.fresh = true;
          pressed.push(BUTTONS[i] || 'other');
          if (i === 1) this.shots.add('bomb');
          if (i === 2) this.shots.add('roll');
        }
      }
    }
    pad.down = down;
    this._down = prev;
    const lean = Math.max(Math.abs(x), Math.abs(y)) < 0.45 ? null : Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up';
    if (lean && lean !== this.stick) pressed.push(lean);
    this.stick = lean;
    return pressed;
  }

  read(autoFire) {
    const { down } = this.pad, input = this._input;
    input.start = false;
    input.pause = false;
    input.left = down.has(14) || this.touch.has('left');
    input.right = down.has(15) || this.touch.has('right');
    input.up = down.has(12) || this.touch.has('up');
    input.down = down.has(13) || this.touch.has('down');
    input.fire = down.has(0) || down.has(7) || this.touch.has('fire') || !!this.pointer || autoFire;
    input.focus = down.has(4) || down.has(6) || this.touch.has('focus');
    for (const code of this.held) {
      const action = KEYS[code];
      if (action && action !== 'bomb' && action !== 'roll') input[action] = true;
    }
    input.bomb = this.shots.has('bomb');
    input.roll = this.shots.has('roll');
    input.moveX = this.pad.x;
    input.moveY = this.pad.y;
    input.pointerActive = !!this.pointer;
    input.pointerX = this.aim.x;
    input.pointerY = this.aim.y;
    if (this.shots.size) this.shots.clear();
    return input;
  }

  tapped() {
    const fresh = this.fresh;
    this.fresh = false;
    return fresh;
  }
  hold(code) {
    this.held.add(code);
  }

  clear() {
    this.held.clear();
    this.shots.clear();
    this.touch.clear();
    this.pointer = null;
    this.fresh = false;
  }
}
