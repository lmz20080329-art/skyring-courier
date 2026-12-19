/** Keyboard, pointer and touch controls. Input is sampled by the simulation, never by render. */
const clamp = (v,
 lo,
 hi) => Math.max(lo,
 Math.min(hi,
 v));

export class Input {
  
  constructor(canvas,
   onAction = () => {
    
  }
  ) {
    
    this.canvas = canvas;
    
    this.keys = new Set();
    
    this.pointer = {
       active: false,
       x: 0,
       y: 0,
       steerX: 0,
       steerY: 0
    }
    ;
    
    this.actions = {
       start: false,
       pause: false,
       restart: false,
       mute: false,
       roll: false
    }
    ;
    
    this.touchBoost = false;
    
    this.onAction = onAction;
    
    window.addEventListener('keydown',
     e => this.keyDown(e));
    
    window.addEventListener('keyup',
     e => this.keys.delete(e.code));
    
    canvas.addEventListener('pointerdown',
     e => this.pointerDown(e));
    
    canvas.addEventListener('pointermove',
     e => this.pointerMove(e));
    
    canvas.addEventListener('pointerup',
     e => this.pointerUp(e));
    
    canvas.addEventListener('pointercancel',
     e => this.pointerUp(e));
    
    canvas.addEventListener('contextmenu',
     e => e.preventDefault());
    
  }
  keyDown(e) {
    
    const codes = ['ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space'];
    
    if (codes.includes(e.code)) e.preventDefault();
    
    if (e.repeat) return;
    
    this.keys.add(e.code);
    
    if (e.code === 'Enter') this.actions.start = true;
    
    if (e.code === 'Escape' || e.code === 'KeyP') this.actions.pause = true;
    
    if (e.code === 'KeyR') this.actions.restart = true;
    
    if (e.code === 'KeyM') this.actions.mute = true;
    
    if (e.code === 'Space') this.actions.roll = true;
    
  }
  position(e) {
    
    const rect = this.canvas.getBoundingClientRect();
    
    return {
       x: (e.clientX - rect.left) / rect.width * 1280,
       y: (e.clientY - rect.top) / rect.height * 720
    }
    ;
    
  }
  pointerDown(e) {
    
    this.canvas.setPointerCapture?.(e.pointerId);
    
    const p = this.position(e);
    
    this.pointer.active = true;
    
    this.pointer.x = p.x;
     this.pointer.y = p.y;
    
    this.pointer.steerX = clamp((p.x - 640) / 430,
     -1,
     1);
    
    this.pointer.steerY = clamp((p.y - 390) / 250,
     -1,
     1);
    
    if (p.x > 1050 && p.y > 570) this.touchBoost = true;
    
    this.actions.start = true;
    
    this.onAction('gesture');
    
  }
  pointerMove(e) {
    
    if (!this.pointer.active) return;
    
    const p = this.position(e);
    
    this.pointer.x = p.x;
     this.pointer.y = p.y;
    
    this.pointer.steerX = clamp((p.x - 640) / 430,
     -1,
     1);
    
    this.pointer.steerY = clamp((p.y - 390) / 250,
     -1,
     1);
    
    this.touchBoost = p.x > 1050 && p.y > 570;
    
  }
  pointerUp() {
     this.pointer.active = false;
     this.touchBoost = false;
    
  }
  consume(name) {
     const value = this.actions[name];
     this.actions[name] = false;
     return value;
    
  }
  get steerX() {
    
    const keyboard = (this.keys.has('ArrowRight') || this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('ArrowLeft') || this.keys.has('KeyA') ? 1 : 0);
    
    return keyboard || (this.pointer.active ? this.pointer.steerX : 0);
    
  }
  get steerY() {
    
    const keyboard = (this.keys.has('ArrowDown') || this.keys.has('KeyS') ? 1 : 0) - (this.keys.has('ArrowUp') || this.keys.has('KeyW') ? 1 : 0);
    
    return keyboard || (this.pointer.active ? this.pointer.steerY : 0);
    
  }
  get boosting() {
     return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBoost;
    
  }
  get braking() {
     return this.keys.has('ControlLeft') || this.keys.has('ControlRight') || this.keys.has('KeyC');
    
  }
  get rolling() {
     return this.keys.has('Space');
    
  }
  
}
