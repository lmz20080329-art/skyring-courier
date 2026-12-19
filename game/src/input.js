import { clamp, WIDTH, HEIGHT } from './courses.js';

// Input owns physical controls; the scene decides what each action means.
export class Input {
  constructor(canvas, onGesture) {
    this.canvas = canvas;
    this.onGesture = onGesture;
    this.keys = new Set();
    this.actions = [];
    this.pointers = new Map();
    this.drag = null;
    this.touchBoost = false;
    this.pointerX = WIDTH / 2;
    this.pointerY = HEIGHT / 2;
    this.lastPointer = null;
    this.bind();
  }

  bind() {
    const controlled = new Set([
      'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space',
      'ShiftLeft', 'ShiftRight', 'ControlLeft', 'ControlRight',
      'KeyC', 'Escape', 'Enter',
    ]);
    window.addEventListener('keydown', (event) => {
      if (controlled.has(event.code)) {
        event.preventDefault();
      }
      this.onGesture();
      this.keys.add(event.code);
      if (event.repeat) {
        return;
      }
      const mapping = {
        Space: 'roll',
        KeyP: 'pause',
        Escape: 'pause',
        KeyM: 'mute',
        KeyR: 'restart',
        Enter: 'start',
        Digit1: 'course0',
        Digit2: 'course1',
        Digit3: 'course2',
      };
      if (mapping[event.code]) {
        this.actions.push(mapping[event.code]);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.release();
      this.actions.push('blur');
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.release();
        this.actions.push('blur');
      }
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.onGesture();
      const position = this.position(event);
      const boost = event.pointerType === 'touch'
        && position.x > 1090 && position.y > 540;
      const pointer = {
        id: event.pointerId,
        startX: position.x,
        startY: position.y,
        x: position.x,
        y: position.y,
        boost,
        moved: false,
      };
      this.pointers.set(event.pointerId, pointer);
      if (boost) {
        this.touchBoost = true;
      } else if (!this.drag) {
        this.drag = pointer;
      }
      this.lastPointer = event.pointerType;
      this.pointerX = position.x;
      this.pointerY = position.y;
      this.canvas.setPointerCapture(event.pointerId);
    });
    this.canvas.addEventListener('pointermove', (event) => {
      const position = this.position(event);
      this.pointerX = position.x;
      this.pointerY = position.y;
      const pointer = this.pointers.get(event.pointerId);
      if (!pointer) {
        return;
      }
      pointer.x = position.x;
      pointer.y = position.y;
      const travel = Math.hypot(
        pointer.x - pointer.startX,
        pointer.y - pointer.startY,
      );
      pointer.moved ||= travel > 12;
    });
    const finish = (event) => {
      const pointer = this.pointers.get(event.pointerId);
      if (!pointer) {
        return;
      }
      if (!pointer.moved && !pointer.boost && event.type === 'pointerup') {
        this.actions.push({
          type: 'click',
          x: pointer.x,
          y: pointer.y,
        });
      }
      this.pointers.delete(event.pointerId);
      if (this.drag === pointer) {
        this.drag = null;
      }
      this.touchBoost = [...this.pointers.values()].some((item) => item.boost);
    };
    this.canvas.addEventListener('pointerup', finish);
    this.canvas.addEventListener('pointercancel', finish);
    this.canvas.addEventListener('lostpointercapture', finish);
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    this.canvas.style.touchAction = 'none';
    this.canvas.style.width = '100%';
    this.canvas.style.height = '100%';
    this.canvas.style.objectFit = 'contain';
  }

  position(event) {
    const bounds = this.canvas.getBoundingClientRect();
    const scale = Math.min(bounds.width / WIDTH, bounds.height / HEIGHT);
    const offsetX = (bounds.width - WIDTH * scale) / 2;
    const offsetY = (bounds.height - HEIGHT * scale) / 2;
    return {
      x: (event.clientX - bounds.left - offsetX) / scale,
      y: (event.clientY - bounds.top - offsetY) / scale,
    };
  }

  release() {
    this.keys.clear();
    this.pointers.clear();
    this.drag = null;
    this.touchBoost = false;
  }

  held(...codes) {
    return codes.some((code) => this.keys.has(code));
  }

  sample() {
    let turn = Number(this.held('ArrowRight', 'KeyD'))
      - Number(this.held('ArrowLeft', 'KeyA'));
    let climb = Number(this.held('ArrowUp', 'KeyW'))
      - Number(this.held('ArrowDown', 'KeyS'));
    if (this.drag) {
      turn += (this.drag.x - this.drag.startX) / 115;
      climb -= (this.drag.y - this.drag.startY) / 115;
    }
    return {
      turn: clamp(turn, -1, 1),
      climb: clamp(climb, -1, 1),
      boost: this.held('ShiftLeft', 'ShiftRight') || this.touchBoost,
      brake: this.held('KeyC', 'ControlLeft', 'ControlRight'),
    };
  }

  consume() {
    const pending = this.actions;
    this.actions = [];
    return pending;
  }
}
