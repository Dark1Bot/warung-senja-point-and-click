// Warung Senja — all sound is synthesized live with WebAudio.
// No audio files, no network: every note, sizzle and cricket is math.
export const AudioEngine = {
  ctx: null,
  muted: false,
  musicTimer: null,
  cricketTimer: null,
  started: false,

  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.ctx) this.ctx.suspend();
    if (!this.muted && this.ctx) this.ctx.resume();
    return this.muted;
  },

  // A short plucked string on the pelog-ish pentatonic scale (C D E G A).
  pluck(freq, when, dur = 0.9, vol = 0.16) {
    if (!this.ctx || this.muted) return;
    const t = when;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc2.type = 'sine';
    osc.frequency.value = freq;
    osc2.frequency.value = freq * 2.01;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(vol, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const g2 = this.ctx.createGain();
    g2.gain.value = 0.25;
    osc.connect(gain); osc2.connect(g2); g2.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t); osc2.start(t);
    osc.stop(t + dur + 0.05); osc2.stop(t + dur + 0.05);
  },

  // Gentle looping melody: a slow pentatonic phrase, different each bar.
  startMusic() {
    if (!this.ctx || this.started) return;
    this.started = true;
    const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
    const phrase = [0, 2, 4, 7, 4, 2, 5, 4, 3, 2, 1, 0, 2, 4, 7, 5];
    let step = 0;
    const tick = () => {
      if (!this.ctx) return;
      const now = this.ctx.currentTime + 0.05;
      const n = phrase[step % phrase.length];
      this.pluck(scale[n], now, 1.4, 0.11);
      if (step % 4 === 0) this.pluck(scale[n] / 2, now, 2.2, 0.07);
      step++;
      this.musicTimer = setTimeout(tick, 520);
    };
    tick();
  },

  // Filtered noise burst: the stove sizzle.
  sizzle() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const len = this.ctx.sampleRate * 0.7;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 0.7;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.7);
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  },

  // Night crickets: tiny high chirps in pairs.
  chirp() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    for (let k = 0; k < 3; k++) {
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = 'sine';
      o.frequency.value = 4200 + Math.random() * 600;
      g.gain.setValueAtTime(0, t + k * 0.07);
      g.gain.linearRampToValueAtTime(0.035, t + k * 0.07 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + k * 0.07 + 0.06);
      o.connect(g); g.connect(this.ctx.destination);
      o.start(t + k * 0.07); o.stop(t + k * 0.07 + 0.08);
    }
  },

  startCrickets() {
    if (this.cricketTimer) return;
    const loop = () => {
      this.chirp();
      this.cricketTimer = setTimeout(loop, 1400 + Math.random() * 2200);
    };
    loop();
  },

  // Rooster crow at dawn: a rising sweep with vibrato.
  crow() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(620, t);
    o.frequency.linearRampToValueAtTime(940, t + 0.28);
    o.frequency.linearRampToValueAtTime(760, t + 0.5);
    o.frequency.linearRampToValueAtTime(1050, t + 0.75);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.95);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 2200;
    o.connect(f); f.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 1.0);
  },

  // Success chime: three ascending plucks.
  chime() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.pluck(523.25, t, 1.0, 0.14);
    this.pluck(659.25, t + 0.12, 1.0, 0.14);
    this.pluck(783.99, t + 0.24, 1.4, 0.16);
  },

  // Soft thock for picking something up.
  pickup() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    this.pluck(392.0, t, 0.35, 0.12);
    this.pluck(587.33, t + 0.07, 0.4, 0.1);
  },

  // Low wooden knock for a locked door.
  knock() {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(180, t);
    o.frequency.exponentialRampToValueAtTime(90, t + 0.12);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    o.connect(g); g.connect(this.ctx.destination);
    o.start(t); o.stop(t + 0.16);
  },
};
