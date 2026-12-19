/** Small self-contained WebAudio soundscape; context starts only after a user gesture. */
export class FlightAudio {
  
  constructor() {
     this.ctx = null;
     this.master = null;
     this.engine = null;
     this.engineGain = null;
     this.wind = null;
     this.windGain = null;
     this.muted = false;
    
  }
  start() {
    
    if (this.ctx) {
       this.ctx.resume?.();
       return;
      
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    
    if (!AC) return;
    
    this.ctx = new AC();
     this.master = this.ctx.createGain();
     this.master.gain.value = .42;
     this.master.connect(this.ctx.destination);
    
    this.engine = this.ctx.createOscillator();
     this.engine.type = 'sawtooth';
     this.engine.frequency.value = 88;
    
    this.engineGain = this.ctx.createGain();
     this.engineGain.gain.value = .045;
     this.engine.connect(this.engineGain);
     this.engineGain.connect(this.master);
     this.engine.start();
    
    const buffer = this.ctx.createBuffer(1,
     this.ctx.sampleRate * 2,
     this.ctx.sampleRate),
     data = buffer.getChannelData(0);
    
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * .28;
    
    this.wind = this.ctx.createBufferSource();
     this.wind.buffer = buffer;
     this.wind.loop = true;
    
    const filter = this.ctx.createBiquadFilter();
     filter.type = 'lowpass';
     filter.frequency.value = 700;
    
    this.windGain = this.ctx.createGain();
     this.windGain.gain.value = 0;
     this.wind.connect(filter);
     filter.connect(this.windGain);
     this.windGain.connect(this.master);
     this.wind.start();
    
  }
  update(plane) {
    
    if (!this.ctx) return;
    
    const now = this.ctx.currentTime;
    
    this.engine.frequency.setTargetAtTime(72 + plane.throttle * 84,
     now,
     .12);
    
    this.engineGain.gain.setTargetAtTime(.025 + plane.throttle * .04,
     now,
     .16);
    
    this.windGain.gain.setTargetAtTime(Math.max(0,
     (plane.speed - 100) / 1050),
     now,
     .25);
    
  }
  setMuted(value) {
     this.muted = value;
     if (this.master) this.master.gain.setTargetAtTime(value ? 0 : .42,
     this.ctx.currentTime,
     .04);
    
  }
  tone(freq,
   duration,
   type = 'sine',
   gain = .16,
   delay = 0) {
    
    if (!this.ctx || this.muted) return;
    
    const t = this.ctx.currentTime + delay,
     osc = this.ctx.createOscillator(),
     amp = this.ctx.createGain();
    
    osc.type = type;
     osc.frequency.setValueAtTime(freq,
     t);
     amp.gain.setValueAtTime(.001,
     t);
     amp.gain.exponentialRampToValueAtTime(gain,
     t + .025);
     amp.gain.exponentialRampToValueAtTime(.001,
     t + duration);
    
    osc.connect(amp);
     amp.connect(this.master);
     osc.start(t);
     osc.stop(t + duration + .03);
    
  }
  event(kind) {
    
    if (kind === 'ring') {
       [660,
       880,
       1108].forEach((f,
      i) => this.tone(f,
      .24,
      'sine',
      .19,
      i*.09));
      
    }
    if (kind === 'star') {
       [880,
      1320,
      1760].forEach((f,
      i) => this.tone(f,
      .13,
      'sine',
      .13,
      i*.055));
      
    }
    if (kind === 'roll') this.tone(260,
    .3,
    'triangle',
    .11);
    
    if (kind === 'hazard') {
       this.tone(95,
      .42,
      'sawtooth',
      .22);
       this.tone(150,
      .25,
      'square',
      .12,
      .08);
      
    }
    if (kind === 'warning') this.tone(520,
    .12,
    'square',
    .09);
    
    if (kind === 'crash') {
       this.tone(70,
      .8,
      'sawtooth',
      .3);
       this.tone(43,
      .7,
      'triangle',
      .25,
      .07);
      
    }
    if (kind === 'land') [523,
    659,
    784,
    1046].forEach((f,
    i) => this.tone(f,
    .38,
    'sine',
    .16,
    i*.13));
    
  }
  
}
