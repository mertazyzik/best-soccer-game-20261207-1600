// Synthesised sound only — no audio files. Everything is an oscillator or a
// filtered noise burst through WebAudio, unlocked on the first user gesture.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch { /* audio is optional; the game plays silently */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  _tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.02);
    } catch { /* ignore */ }
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass'; filter.frequency.value = filterFreq || 1200;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter); filter.connect(g); g.connect(this.master);
      src.start(t0);
    } catch { /* ignore */ }
  }

  kick(power) { // boot thump, deeper when the shot is harder
    this._noise(0.09, 0.5, 900);
    this._tone(140 - power * 4, 0.12, 'sine', 0.5, 60);
  }
  pass() { this._noise(0.06, 0.3, 1400); this._tone(220, 0.07, 'triangle', 0.25, 180); }
  bounce() { this._tone(180, 0.06, 'sine', 0.2, 120); }
  post() { this._tone(620, 0.18, 'square', 0.18, 420); this._noise(0.08, 0.25, 2600); }
  whistle(long) { // referee's whistle: two sharp blasts for full time, one for kickoff
    this._tone(2350, 0.14, 'square', 0.12);
    if (long) {
      setTimeout(() => this._tone(2350, 0.22, 'square', 0.12), 180);
      setTimeout(() => this._tone(2350, 0.34, 'square', 0.14), 480);
    }
  }
  goal() { // crowd roar + rising cheer whistle
    this._noise(1.4, 0.55, 800);
    this._tone(520, 0.5, 'sawtooth', 0.08, 880);
    setTimeout(() => this._tone(660, 0.4, 'sawtooth', 0.08, 990), 120);
  }
  select() { this._tone(660, 0.07, 'triangle', 0.25, 880); }
  denied() { this._tone(160, 0.12, 'square', 0.15, 110); }
}
