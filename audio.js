// =========================================================================
// Winter Campus Audio Engine:
// - Studio-reverb stereo looping BGM tracks (bgm_battle.wav & bgm_menu.wav)
// - Supports 1-click custom MP3/WAV/OGG user BGM upload!
// - 12 crisp Web Audio sound effects
// =========================================================================
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.sfxMuted = false;
    this.bgmMuted = false;
    this.mode = 'menu'; // 'menu' | 'battle' | 'paused'
    this.unlocked = false;

    // Pre-rendered stereo BGM tracks
    this.tracks = {
      menu: new Audio('./music/bgm_menu.wav'),
      battle: new Audio('./music/bgm_battle.wav')
    };
    this.tracks.menu.loop = true;
    this.tracks.menu.volume = 0.42;
    this.tracks.battle.loop = true;
    this.tracks.battle.volume = 0.48;
    this.customTrack = null;
  }

  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    this._syncBgmPlayback();
  }

  setMode(mode) {
    this.mode = mode;
    this._syncBgmPlayback();
  }

  setCustomBgmUrl(url) {
    if (this.customTrack) {
      this.customTrack.pause();
      this.customTrack = null;
    }
    const a = new Audio(url);
    a.loop = true;
    a.volume = 0.50;
    this.customTrack = a;
    this.bgmMuted = false;
    this.unlocked = true;
    this._syncBgmPlayback();
  }

  _syncBgmPlayback() {
    const all = [this.tracks.menu, this.tracks.battle, ...(this.customTrack ? [this.customTrack] : [])];
    if (!this.unlocked || this.bgmMuted || this.mode === 'paused') {
      all.forEach(a => a.pause());
      return;
    }
    const active = this.customTrack ? this.customTrack : (this.mode === 'battle' ? this.tracks.battle : this.tracks.menu);
    all.forEach(a => {
      if (a !== active) {
        a.pause();
        try { a.currentTime = 0; } catch (_) {}
      }
    });
    if (active.paused) {
      active.play().catch(() => {});
    }
  }

  toggleSfx() {
    this.sfxMuted = !this.sfxMuted;
    return this.sfxMuted;
  }

  toggleBgm() {
    this.bgmMuted = !this.bgmMuted;
    this._syncBgmPlayback();
    return this.bgmMuted;
  }

  // --- 12 Crisp Sound Effects ---
  _noiseBurst(dur, filterType, freq, vol) {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const size = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, size, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < size; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = filterType; f.frequency.setValueAtTime(freq, t);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(this.ctx.destination);
    src.start(t);
  }

  playStep() { this._noiseBurst(0.055, 'bandpass', 1500, 0.045); }

  playJump() {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.13);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.15);
  }

  playLand() { this._noiseBurst(0.09, 'lowpass', 520, 0.09); }

  playDash() {
    this._noiseBurst(0.18, 'bandpass', 1800, 0.11);
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.exponentialRampToValueAtTime(180, t + 0.15);
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.17);
  }

  playSlide() { this._noiseBurst(0.28, 'bandpass', 950, 0.095); }

  playThrow(charged = false) {
    if (this.sfxMuted || !this.ctx) return;
    this._noiseBurst(charged ? 0.16 : 0.10, 'bandpass', charged ? 1200 : 1600, charged ? 0.10 : 0.06);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(charged ? 320 : 410, t);
    osc.frequency.exponentialRampToValueAtTime(charged ? 90 : 155, t + 0.15);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(charged ? 0.16 : 0.10, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.17);
  }

  playChargeTick(level = 0.5) {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480 + level * 440, t);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.09);
  }

  playSplat(dist = 10) {
    const vol = Math.max(0.01, Math.min(0.08, 0.14 / (1 + dist * 0.08)));
    this._noiseBurst(0.08, 'lowpass', 680, vol);
  }

  playHit(isKill = false) {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(isKill ? 660 : 520, t);
    osc.frequency.exponentialRampToValueAtTime(isKill ? 1046 : 310, t + 0.11);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.14);
    if (isKill) {
      // Extra arcade KO sparkle chord
      [880, 1174, 1318].forEach((freq, i) => {
        const o2 = this.ctx.createOscillator();
        const g2 = this.ctx.createGain();
        o2.type = 'sine';
        o2.frequency.setValueAtTime(freq, t + i * 0.045);
        g2.gain.setValueAtTime(0.09, t + i * 0.045);
        g2.gain.exponentialRampToValueAtTime(0.001, t + i * 0.045 + 0.18);
        o2.connect(g2); g2.connect(this.ctx.destination);
        o2.start(t + i * 0.045); o2.stop(t + i * 0.045 + 0.19);
      });
    }
  }

  // 使用者被雪球砸到／被鵝啄到：雪球悶擊聲＋人聲共振峰「嗚哇／哎喲！」痛呼聲
  playHurt() {
    this._noiseBurst(0.13, 'bandpass', 1600, 0.14);
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const jitter = 0.92 + Math.random() * 0.18;
    // 1. 低頻胸口悶擊感
    const thud = this.ctx.createOscillator();
    const thudG = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(135, t);
    thud.frequency.exponentialRampToValueAtTime(48, t + 0.12);
    thudG.gain.setValueAtTime(0.18, t);
    thudG.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    thud.connect(thudG); thudG.connect(this.ctx.destination);
    thud.start(t); thud.stop(t + 0.14);

    // 2. 人聲共振峰痛呼（"哎喲！/ 嗚啊！"）
    const voice = this.ctx.createOscillator();
    voice.type = 'sawtooth';
    voice.frequency.setValueAtTime(295 * jitter, t + 0.01);
    voice.frequency.exponentialRampToValueAtTime(220 * jitter, t + 0.10);
    voice.frequency.exponentialRampToValueAtTime(145 * jitter, t + 0.29);

    [
      { f0: 740, f1: 480, q: 4.5, gain: 0.18 },
      { f0: 1480, f1: 980, q: 5.0, gain: 0.11 }
    ].forEach((fm) => {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = fm.q;
      bp.frequency.setValueAtTime(fm.f0 * jitter, t + 0.01);
      bp.frequency.exponentialRampToValueAtTime(fm.f1 * jitter, t + 0.29);
      const vg = this.ctx.createGain();
      vg.gain.setValueAtTime(0.001, t + 0.01);
      vg.gain.linearRampToValueAtTime(fm.gain, t + 0.04);
      vg.gain.exponentialRampToValueAtTime(0.001, t + 0.31);
      voice.connect(bp); bp.connect(vg); vg.connect(this.ctx.destination);
    });
    voice.start(t + 0.01); voice.stop(t + 0.33);
  }

  // 砸到別人時的喜感慘叫聲（一般命中：「哇啊！／哎呀！」；凍僵淘汰：「啊啊啊啊——！」）
  playEnemyScream(isElim = false, dist = 12) {
    if (this.sfxMuted || !this.ctx || dist > 55) return;
    const vol = Math.max(0.16, Math.min(1.0, 1 - dist / 60));
    const t = this.ctx.currentTime + 0.02;
    const pitchVar = 0.85 + Math.random() * 0.35; // 每個路人音色高低不同！
    const dur = isElim ? 0.56 : 0.27;

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    if (isElim) {
      // 戲劇化下墜長慘叫「啊啊啊啊——！」＋顫音
      osc.frequency.setValueAtTime(590 * pitchVar, t);
      osc.frequency.exponentialRampToValueAtTime(640 * pitchVar, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(215 * pitchVar, t + dur);
      const vib = this.ctx.createOscillator();
      const vibG = this.ctx.createGain();
      vib.frequency.value = 18;
      vibG.gain.value = 26;
      vib.connect(vibG); vibG.connect(osc.frequency);
      vib.start(t); vib.stop(t + dur + 0.02);
    } else {
      // 短促驚呼「哇啊！／哎呀！」
      osc.frequency.setValueAtTime(410 * pitchVar, t);
      osc.frequency.exponentialRampToValueAtTime(580 * pitchVar, t + 0.07);
      osc.frequency.exponentialRampToValueAtTime(320 * pitchVar, t + dur);
    }

    [
      { f0: isElim ? 920 : 820, f1: isElim ? 640 : 540, q: 4.0, gain: (isElim ? 0.22 : 0.16) * vol },
      { f0: isElim ? 1680 : 1850, f1: isElim ? 1150 : 1220, q: 5.0, gain: (isElim ? 0.14 : 0.10) * vol }
    ].forEach((fm) => {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass'; bp.Q.value = fm.q;
      bp.frequency.setValueAtTime(fm.f0, t);
      bp.frequency.exponentialRampToValueAtTime(fm.f1, t + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(fm.gain, t + 0.03);
      g.gain.setValueAtTime(fm.gain * 0.85, t + dur * 0.55);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
      osc.connect(bp); bp.connect(g); g.connect(this.ctx.destination);
    });
    osc.start(t); osc.stop(t + dur + 0.04);
  }

  playReload(done = false) {
    if (this.sfxMuted || !this.ctx) return;
    if (!done) {
      this._noiseBurst(0.11, 'bandpass', 1200, 0.08);
    } else {
      const t = this.ctx.currentTime;
      [659, 880].forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + i * 0.06);
        g.gain.setValueAtTime(0.09, t + i * 0.06);
        g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.06 + 0.14);
        osc.connect(g); g.connect(this.ctx.destination);
        osc.start(t + i * 0.06); osc.stop(t + i * 0.06 + 0.15);
      });
    }
  }

  // Hilarious NCHU White Goose HONK! ("嘎——!" / angry rapid double-honk "嘎！嘎——！！")
  playGooseHonk(volume = 1.0, angry = false) {
    if (this.sfxMuted || !this.ctx || volume <= 0.02) return;
    const vol = Math.min(1.2, Math.max(0.04, volume));
    const bursts = angry ? [0, 0.19] : [0];
    const pitchJitter = 0.94 + Math.random() * 0.14;
    bursts.forEach((offset, bIdx) => {
      const t = this.ctx.currentTime + offset;
      const dur = angry ? (bIdx === 0 ? 0.15 : 0.28) : 0.25;
      const mult = (angry ? (bIdx === 0 ? 1.24 : 1.15) : 1.0) * pitchJitter;
      [340, 690].forEach((baseF, idx) => {
        const osc = this.ctx.createOscillator();
        const f = this.ctx.createBiquadFilter();
        const g = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(baseF * 1.14 * mult, t);
        osc.frequency.exponentialRampToValueAtTime(baseF * 0.84 * mult, t + dur);
        f.type = 'bandpass'; f.Q.value = angry ? 4.2 : 3.2;
        f.frequency.setValueAtTime((idx === 0 ? 820 : 1550) * (angry ? 1.12 : 1.0), t);
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime((idx === 0 ? 0.14 : 0.085) * vol, t + 0.022);
        g.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
        osc.connect(f); f.connect(g); g.connect(this.ctx.destination);
        osc.start(t); osc.stop(t + dur + 0.04);
      });
    });
  }

  playExplosion() {
    this._noiseBurst(0.38, 'lowpass', 620, 0.24);
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 0.32);
    g.gain.setValueAtTime(0.22, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.35);
  }

  playClick() {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(780, t);
    osc.frequency.exponentialRampToValueAtTime(1040, t + 0.05);
    g.gain.setValueAtTime(0.07, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(t); osc.stop(t + 0.08);
  }

  playMatchStart() {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    [523, 659, 784, 1046].forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.07);
      g.gain.setValueAtTime(0.12, t + i * 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.25);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + i * 0.07); osc.stop(t + i * 0.07 + 0.26);
    });
  }

  playFanfare(win = true) {
    if (this.sfxMuted || !this.ctx) return;
    const t = this.ctx.currentTime;
    const notes = win ? [523, 659, 784, 1046, 1318] : [523, 493, 440, 392];
    notes.forEach((f, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + i * 0.11);
      g.gain.setValueAtTime(0.14, t + i * 0.11);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.11 + 0.38);
      osc.connect(g); g.connect(this.ctx.destination);
      osc.start(t + i * 0.11); osc.stop(t + i * 0.11 + 0.4);
    });
  }
}
