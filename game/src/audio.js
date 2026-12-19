// A small WebAudio score generated at run time; no samples or remote assets.
export class AudioEngine {
  constructor() {
    this.context = null;
    this.master = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.wind = null;
    this.windGain = null;
    this.muted = false;
    this.ready = false;
  }

  start() {
    if (this.ready) {
      if (this.context.state === 'suspended') {
        this.context.resume();
      }
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      return;
    }
    try {
      this.context = new AudioContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.context.destination);
      this.engineOsc = this.context.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineGain = this.context.createGain();
      this.engineGain.gain.value = 0.018;
      const engineFilter = this.context.createBiquadFilter();
      engineFilter.type = 'lowpass';
      engineFilter.frequency.value = 630;
      this.engineOsc.connect(engineFilter);
      engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.master);
      this.engineOsc.start();
      const noise = this.makeNoiseBuffer(2);
      this.wind = this.context.createBufferSource();
      this.wind.buffer = noise;
      this.wind.loop = true;
      const windFilter = this.context.createBiquadFilter();
      windFilter.type = 'lowpass';
      windFilter.frequency.value = 620;
      this.windGain = this.context.createGain();
      this.windGain.gain.value = 0.002;
      this.wind.connect(windFilter);
      windFilter.connect(this.windGain);
      this.windGain.connect(this.master);
      this.wind.start();
      this.ready = true;
    } catch {
      this.context = null;
      this.ready = false;
    }
  }

  makeNoiseBuffer(seconds) {
    const buffer = this.context.createBuffer(
      1,
      Math.floor(this.context.sampleRate * seconds),
      this.context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let index = 0; index < data.length; index += 1) {
      data[index] = (Math.random() * 2 - 1) * 0.35;
    }
    return buffer;
  }

  update(plane) {
    if (!this.ready || !this.context) {
      return;
    }
    const now = this.context.currentTime;
    const frequency = 74 + plane.throttle * 74 + plane.speed * 0.13;
    this.engineOsc.frequency.setTargetAtTime(frequency, now, 0.12);
    this.windGain.gain.setTargetAtTime(
      plane.speed / 255 * 0.026,
      now,
      0.2,
    );
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master && this.context) {
      this.master.gain.setTargetAtTime(
        this.muted ? 0 : 0.55,
        this.context.currentTime,
        0.03,
      );
    }
    return this.muted;
  }

  tone(frequency, duration, type = 'sine', volume = 0.16, slide = 0) {
    if (!this.ready || !this.context || this.muted) {
      return;
    }
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    const now = this.context.currentTime;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slide) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, frequency + slide),
        now + duration,
      );
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  }

  play(event, strength = 1) {
    if (!this.ready || this.muted) {
      return;
    }
    if (event === 'ring') {
      const base = 600 + Math.min(4, strength) * 90;
      this.tone(base, 0.2, 'sine', 0.18);
      setTimeout(() => this.tone(base * 1.5, 0.28, 'sine', 0.12), 48);
      return;
    }
    if (event === 'star') {
      [880, 1174, 1480].forEach((note, index) => {
        setTimeout(() => this.tone(note, 0.13, 'triangle', 0.1), index * 45);
      });
      return;
    }
    if (event === 'warning') {
      this.tone(310, 0.18, 'square', 0.08, -35);
      return;
    }
    if (event === 'hazard') {
      this.tone(160, 0.35, 'sawtooth', 0.2, -105);
      return;
    }
    if (event === 'crash') {
      this.tone(210, 0.8, 'sawtooth', 0.22, -175);
      return;
    }
    if (event === 'landing') {
      [392, 494, 587, 784].forEach((note, index) => {
        setTimeout(() => this.tone(note, 0.34, 'triangle', 0.14), index * 120);
      });
      return;
    }
    if (event === 'roll') {
      this.tone(740, 0.32, 'triangle', 0.09, 380);
    }
  }
}
