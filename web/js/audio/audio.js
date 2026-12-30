// audio.js -- the game's sound. SFX are synthesized with WebAudio (card swish, tile thump, TR chime, UI tick...).
// The music is rendered orchestral pieces (music_score.js), streamed one after another (music_player.js,
// recorded_track.js): terraforming picks them, and nothing streams before the board is shown.
// The music sits under the SFX (MUS_GAIN); stopMusic() silences and stops it within ~1 s.
import { MusicPlayer, clamp } from './music_player.js';
import { TRACKS } from './music_score.js';
import { RecordedTrack } from './recorded_track.js';

const MUS_GAIN = 0.9;       // music bus gain per unit of the volume slider (ambience sits under the SFX)
const REC_TRIM = 0.6;       // the pieces (mastered at -16 LUFS) relative to the music bus

export class Audio {
  constructor() {
    this.ctx = null;
    this.musicVol = +(localStorage.getItem('musicVol') ?? 28) / 100;   // (the default sits well under the SFX)
    this.sfxVol = +(localStorage.getItem('sfxVol') ?? 70) / 100;
    this.musicOn = localStorage.getItem('musicOn') !== '0';
    this.musicRunning = false;
    this.music = null; this._tf = 0;
  }

  // must be called from a user gesture
  // made: a context that already runs (autoStart)
  unlock(made = null) {
    if (this.ctx) { if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') this.ctx.resume()?.catch?.(() => {}); return; }   // (Safari: no sound device just now, or a call took it: the next click tries again)
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const ctx = this.ctx = made || new C(); this.unlockedAt = performance.now();
    this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(ctx.destination);
    this.comp = ctx.createDynamicsCompressor(); this.comp.threshold.value = -18; this.comp.connect(this.master);
    this.sfx = ctx.createGain(); this.sfx.gain.value = this.sfxVol; this.sfx.connect(this.comp);
    // the SFX reverb returns through this (music-level) bus
    this.mus = ctx.createGain(); this.mus.gain.value = 0;
    this.musLp = ctx.createBiquadFilter(); this.musLp.type = 'lowpass'; this.musLp.frequency.value = 3500; this.musLp.Q.value = 0.5;
    this.mus.connect(this.musLp); this.musLp.connect(this.comp);
    this.reverb = ctx.createConvolver(); this.reverb.buffer = this.impulse(6.5, 2.2);
    this.revOut = ctx.createGain(); this.revOut.gain.value = 0.9;
    this.reverb.connect(this.revOut); this.revOut.connect(this.mus);
    this.sfxRev = ctx.createGain(); this.sfxRev.gain.value = 0.25; this.sfxRev.connect(this.reverb);
    this.noiseBuf = this.makeNoise();
    this.rec = new RecordedTrack(ctx, this.comp, (name, failed) => this.music.ended(name, failed));
    this.music = new MusicPlayer(TRACKS, this.rec);
    try { const p = JSON.parse(sessionStorage.getItem('tfmweb.piece') || 'null'); sessionStorage.removeItem('tfmweb.piece'); if (p && Date.now() - p.ts < 60000) this.music.goOn(p.name, p.at); } catch {}
    if (this.musicOn) this.startMusic();
  }

  // music without a click where the browser allows it (a site often played on, or opened from another page of ours): a
  // context that is not let run is closed again, and the first click makes its own as before
  async autoStart() {
    if (!this.musicOn || this.ctx || this._auto) return;
    this._auto = true;
    try {
      // (not while the game loads: its files and its first pictures come first)
      for (let b; (b = document.getElementById('boot')) && !b.classList.contains('gone');) await new Promise((r) => setTimeout(r, 200));
      if (this.ctx || !this.musicOn) return;
      if (navigator.getAutoplayPolicy && navigator.getAutoplayPolicy('audiocontext') !== 'allowed') return;
      const C = window.AudioContext || window.webkitAudioContext, c = new C();
      if (c.state !== 'running') await new Promise((r) => { c.onstatechange = r; setTimeout(r, 600); });
      c.onstatechange = null;
      if (c.state === 'running' && !this.ctx && this.musicOn) this.unlock(c); else c.close?.().catch(() => {});
    } catch {} finally { this._auto = false; }
  }
  // the piece and where it is, for the next page of this tab (the tutorial, a table, back to the menu): it goes on from there
  remember() { try { const p = this.musicRunning && this.rec?.place(); if (p) sessionStorage.setItem('tfmweb.piece', JSON.stringify({ ...p, ts: Date.now() })); else sessionStorage.removeItem('tfmweb.piece'); } catch {} }

  impulse(sec, decay) {
    const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return b;
  }
  makeNoise() {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }

  setSfx(v) { this.sfxVol = v; localStorage.setItem('sfxVol', Math.round(v * 100)); if (this.sfx) this.sfx.gain.value = v; }
  setMusic(v) {
    this.musicVol = v; localStorage.setItem('musicVol', Math.round(v * 100));
    if (this.mus && this.musicOn && this.musicRunning) this._musicLevel(v * MUS_GAIN, 0.3);
  }
  toggleMusic() {
    this.musicOn = !this.musicOn;
    localStorage.setItem('musicOn', this.musicOn ? '1' : '0');
    if (!this.ctx) return this.musicOn;
    if (this.musicOn) this.startMusic(); else this.stopMusic();
    return this.musicOn;
  }

  // ---- sfx --------------------------------------------------------------------
  noise(dur, f0, f1, q, gain, when = 0, dest = this.sfx) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const src = this.ctx.createBufferSource(); src.buffer = this.noiseBuf;
    const bp = this.ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = q;
    bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + dur * 0.25); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp); bp.connect(g); g.connect(dest);
    src.start(t, Math.random()); src.stop(t + dur + 0.05);
  }
  tone(freq, dur, type = 'sine', gain = 0.2, when = 0, dest = this.sfx, attack = 0.005) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime + when;
    const o = this.ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }
  card() { this.noise(0.22, 5200, 1400, 0.9, 0.35); this.noise(0.06, 3000, 2500, 2, 0.15, 0.17); }
  deal(n = 3) { for (let i = 0; i < n; i++) this.noise(0.16, 4800, 1600, 1, 0.22, i * 0.09); }
  tick() { this.tone(1800, 0.05, 'triangle', 0.06); }
  place() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.35);
    const g = this.ctx.createGain(); g.gain.setValueAtTime(0.55, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); g.connect(this.sfx); o.start(t); o.stop(t + 0.5);
    this.noise(0.5, 900, 200, 0.7, 0.3, 0.02);
    this.noise(0.9, 600, 150, 0.5, 0.12, 0.05, this.sfxRev);
  }
  water() { this.noise(0.9, 800, 2600, 0.6, 0.18); this.noise(1.2, 400, 1200, 0.5, 0.12, 0.2, this.sfxRev); }
  chime(n = 1) {
    const base = [659.25, 783.99, 987.77, 1318.5];
    for (let i = 0; i < Math.min(n, 4); i++) {
      this.tone(base[i], 1.6, 'sine', 0.12, i * 0.09);
      this.tone(base[i] * 2.01, 0.9, 'sine', 0.04, i * 0.09);
      this.tone(base[i], 1.8, 'sine', 0.05, i * 0.09, this.sfxRev);
    }
  }
  coin() { this.tone(1567, 0.12, 'square', 0.03); this.tone(2093, 0.25, 'square', 0.03, 0.06); }
  turn() { this.tone(440, 0.4, 'sine', 0.08); this.tone(660, 0.6, 'sine', 0.07, 0.12); this.tone(660, 0.8, 'sine', 0.05, 0.12, this.sfxRev); }
  bad() { this.tone(180, 0.25, 'sawtooth', 0.05); }
  boom() { this.noise(1.4, 1400, 50, 0.7, 0.45); this.tone(62, 1.1, 'sine', 0.3); this.tone(41, 1.6, 'sine', 0.22, 0.05); }
  fanfare() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => { this.tone(f, 2.2, 'triangle', 0.1, i * 0.14); this.tone(f, 2.5, 'sine', 0.06, i * 0.14, this.sfxRev); }); }

  // ---- music ---------------------------------------------------------------------------------
  get currentTrack() { return this.music ? this.music.current : null; }
  // the volume: the pieces' level, and the bus the SFX reverb returns through
  _musicLevel(v, tc) {
    const now = this.ctx.currentTime, p = this.mus.gain;
    p.cancelScheduledValues(now); p.setValueAtTime(p.value, now); p.setTargetAtTime(v, now, tc);
    this.rec.setLevel(v * REC_TRIM, tc);
  }
  startMusic() {
    if (!this.ctx) return;
    this._musicLevel(this.musicVol * MUS_GAIN, 1.5);
    if (this.musicRunning) return;
    this.musicRunning = true;
    this.rec.unlock();   // (called from a user gesture: a recorded piece may start later, outside one)
    this.music.setTerraform(this._tf);
    this.music.start();
  }
  // silence within ~1 s, or a gentler wind-down over `fade` s (the player's music setting is kept: startMusic resumes)
  stopMusic(fade = null) {
    if (!this.ctx) return;
    this._musicLevel(0, fade ? fade / 4 : 0.18);
    if (!this.musicRunning) return;
    this.musicRunning = false;
    this.music.stop(fade || undefined);
  }
  // terraforming progress 0..1 from the raw globals: picks the pieces
  setTerraform(temp, oxy, oceans) {
    this._tf = clamp(((temp + 30) / 38 + oxy / 14 + oceans / 9) / 3, 0, 1);
    if (this.music) this.music.setTerraform(this._tf);
  }
  // another piece now (by terraforming if name is omitted / unknown)
  nextTrack(name) { if (this.music && this.musicRunning) this.music.nextTrack(name); }
}
