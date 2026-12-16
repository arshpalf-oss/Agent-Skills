/**
 * Axiom sound engine. Everything is synthesised with the Web Audio API (no files).
 * Rules (from the build-game-audio-feedback skill): unlock on a user gesture, honour mute,
 * cap simultaneous voices, release nodes when done, never restart the drone on state change.
 */
const SCALE = [392, 440, 523.25, 587.33, 659.25]; // G A C D E
const MAX_VOICES = 10;

class Sfx {
  private ctx?: AudioContext;
  private master?: GainNode;
  private analyser?: AnalyserNode;
  private droneFilter?: BiquadFilterNode;
  private droneOsc: OscillatorNode[] = [];
  private noise?: AudioBuffer;
  private voices = 0;
  muted = true;
  private bins = new Uint8Array(32);

  /** Call from a click. `on` = start with sound. */
  init(on: boolean) {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0;
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 128;
      this.analyser.smoothingTimeConstant = 0.8;
      this.master.connect(this.analyser);
      this.analyser.connect(this.ctx.destination);
      this.startDrone();
      document.addEventListener("visibilitychange", () => {
        if (!this.ctx) return;
        if (document.hidden) void this.ctx.suspend();
        else if (!this.muted) void this.ctx.resume();
      });
    }
    this.setMuted(!on);
  }

  setMuted(m: boolean) {
    this.muted = m;
    if (!this.ctx || !this.master) return;
    if (!m) void this.ctx.resume();
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(m ? 0 : 0.9, t, 0.12);
  }

  private startDrone() {
    const c = this.ctx!;
    this.droneFilter = c.createBiquadFilter();
    this.droneFilter.type = "lowpass";
    this.droneFilter.frequency.value = 220;
    this.droneFilter.Q.value = 4;
    const g = c.createGain();
    g.gain.value = 0.05;
    for (const [f, d] of [[55, 0], [55, 6], [82.4, -4]] as const) {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.value = f;
      o.detune.value = d;
      o.connect(this.droneFilter);
      o.start();
      this.droneOsc.push(o);
    }
    const lfo = c.createOscillator();
    const lg = c.createGain();
    lfo.frequency.value = 0.07;
    lg.gain.value = 90;
    lfo.connect(lg).connect(this.droneFilter.frequency);
    lfo.start();
    this.droneFilter.connect(g).connect(this.master!);
  }

  /** 0..1 from the dial: opens the drone filter and lifts its pitch a little. */
  setEnergy(e: number) {
    if (!this.ctx || !this.droneFilter) return;
    const t = this.ctx.currentTime;
    this.droneFilter.frequency.setTargetAtTime(200 + e * 1100, t, 0.15);
    this.droneOsc.forEach((o, i) => o.frequency.setTargetAtTime([55, 55, 82.4][i] * (1 + e * 0.35), t, 0.2));
  }

  private live(): AudioContext | undefined {
    if (!this.ctx || this.muted || this.voices >= MAX_VOICES) return undefined;
    return this.ctx;
  }

  private tone(freq: number, dur: number, type: OscillatorType, vol: number, slideTo?: number, delay = 0) {
    const c = this.live();
    if (!c) return;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master!);
    this.voices++;
    o.onended = () => {
      this.voices--;
      o.disconnect();
      g.disconnect();
    };
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  private sweep(from: number, to: number, dur: number, vol: number) {
    const c = this.live();
    if (!c) return;
    this.noise ??= (() => {
      const b = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    })();
    const t = c.currentTime;
    const s = c.createBufferSource();
    s.buffer = this.noise;
    s.loop = true;
    const f = c.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 2;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master!);
    this.voices++;
    s.onended = () => {
      this.voices--;
      s.disconnect();
      g.disconnect();
    };
    s.start(t);
    s.stop(t + dur + 0.05);
  }

  /** Row hover: a soft pitched blip, one note per tool. */
  hover(i: number) {
    this.tone(SCALE[i % 5], 0.16, "sine", 0.07);
    this.tone(SCALE[i % 5] * 2, 0.08, "triangle", 0.02);
  }
  /** Dial detent / small UI tick. */
  tick(pitch = 1) {
    this.tone(1800 * pitch, 0.03, "square", 0.015);
  }
  /** Switch / toggle. */
  toggle(on: boolean) {
    this.tone(on ? 520 : 340, 0.09, "triangle", 0.06, on ? 780 : 220);
  }
  ping() {
    this.tone(880, 0.5, "sine", 0.08, 440);
    this.tone(1320, 0.35, "sine", 0.03, 660, 0.05);
  }
  /** Opening a tool: air sweep + a rising chord. */
  open(i: number) {
    this.sweep(300, 5200, 0.7, 0.16);
    const r = SCALE[i % 5] / 2;
    [1, 1.5, 2].forEach((m, k) => this.tone(r * m, 0.9, "sine", 0.05, undefined, 0.12 + k * 0.05));
  }
  back() {
    this.sweep(4200, 260, 0.5, 0.1);
    this.tone(220, 0.3, "sine", 0.05, 110);
  }

  /** One timbre per tool so each node sounds like itself. */
  node(i: number) {
    if (i === 0) {
      this.tone(1568, 0.35, "sine", 0.05, 1175);
      this.tone(2349, 0.2, "sine", 0.015, undefined, 0.04);
    } else if (i === 1) {
      this.tone(392, 0.28, "triangle", 0.07, 330);
      this.tone(784, 0.12, "sine", 0.02);
    } else if (i === 2) {
      this.tone(110, 0.18, "square", 0.06, 70);
      this.sweep(900, 200, 0.12, 0.05);
    } else if (i === 3) {
      this.tone(1300, 0.04, "square", 0.025);
      this.tone(900, 0.05, "square", 0.02, undefined, 0.14);
    } else {
      this.tone(523.25, 0.3, "sine", 0.06);
      this.tone(1046.5, 0.18, "sine", 0.025, undefined, 0.03);
    }
  }
  /** Chapter change while scrolling. */
  chapter() {
    this.tone(260, 0.25, "sine", 0.035, 180);
  }
  /** Terminal keystroke. */
  key() {
    this.tone(1300 + Math.random() * 500, 0.02, "square", 0.01);
  }
  error() {
    this.tone(150, 0.22, "sawtooth", 0.05, 90);
  }
  /** Boot sound after the gate. */
  boot() {
    this.sweep(120, 3000, 1.2, 0.12);
    [0, 2, 4].forEach((n, k) => this.tone(SCALE[n] / 2, 1.4, "sine", 0.04, undefined, 0.4 + k * 0.12));
  }


  /* Scout foley: paper, pins, stamps and string, all synthesised. */
  /** Card picked up or set down. */
  paper(up = true) {
    this.sweep(up ? 2200 : 3400, up ? 5200 : 1400, 0.14, 0.07);
  }
  /** Card flips over. */
  flip() {
    this.sweep(1200, 4600, 0.2, 0.08);
    this.tone(300, 0.06, "triangle", 0.03, undefined, 0.16);
  }
  /** Pushpin in or out. */
  pin(on = true) {
    this.tone(on ? 1900 : 1400, 0.03, "square", 0.03);
    this.tone(on ? 160 : 220, 0.1, "sine", 0.06, on ? 90 : 160, 0.02);
  }
  /** Verdict stamp thump. */
  stamp() {
    this.tone(90, 0.22, "sine", 0.18, 45);
    this.sweep(900, 180, 0.12, 0.1);
    this.tone(260, 0.05, "square", 0.025, undefined, 0.01);
  }
  /** String plucked as a card is dragged or a link is highlighted. */
  twang(pitch = 1) {
    this.tone(330 * pitch, 0.35, "triangle", 0.045, 300 * pitch);
    this.tone(660 * pitch, 0.18, "sine", 0.015, 600 * pitch);
  }
  /** Results landing on the board. */
  deal() {
    this.sweep(1800, 3600, 0.09, 0.05);
  }


  /* Kronos foley: watch movement, switches and bell. */
  /** Escapement tick; alternate `odd` for tick and tock. */
  kTick(odd = false, vol = 1) {
    this.tone(odd ? 2300 : 2700, 0.018, "square", 0.012 * vol);
    this.sweep(odd ? 5200 : 6200, 2400, 0.03, 0.035 * vol);
  }
  /** Heavy brass switch thrown. */
  kClunk(on = true) {
    this.tone(on ? 140 : 110, 0.12, "sine", 0.12, 60);
    this.tone(on ? 2100 : 1500, 0.025, "square", 0.025);
    this.sweep(2600, 900, 0.05, 0.06);
  }
  /** Small bell: a few inharmonic partials with a long tail. */
  kChime(pitch = 1) {
    [[880, 0.07, 1.6], [1760, 0.035, 1.1], [2637, 0.02, 0.8], [3520, 0.012, 0.5]].forEach(([f, v, d], i) => this.tone(f * pitch, d, "sine", v, undefined, i * 0.004));
  }
  /** Crown wound: a short ratchet of n clicks. */
  kWind(n = 5) {
    for (let i = 0; i < n; i++) { this.tone(1500 + i * 60, 0.012, "square", 0.02, undefined, i * 0.045); this.sweep(4200, 1800, 0.02, 0.03); }
  }


  /* Study foley: quiet pencil, paper and soft bells. Deliberately lower than the other sets. */
  /** Soft key tap when a keyword is added. */
  sTap() { this.tone(1500, 0.02, "sine", 0.012); this.sweep(4200, 2600, 0.025, 0.012); }
  /** Pencil scratch when a priority changes; level 1 adds a low touch. */
  sMark(level = 2) {
    this.sweep(level === 1 ? 1800 : 3200, level === 3 ? 5200 : 2400, 0.11, 0.03);
    if (level === 1) this.tone(180, 0.1, "sine", 0.04, 120, 0.02);
  }
  /** Record on (rising) or off (falling). */
  sRec(on = true) { this.tone(on ? 520 : 780, 0.12, "sine", 0.035, on ? 780 : 520); this.tone(on ? 1040 : 1560, 0.08, "sine", 0.01, undefined, 0.02); }
  /** Page turn between views. */
  sPage() { this.sweep(1700, 3300, 0.1, 0.03); }
  /** Faint tick while notes are being built. */
  sBuild(i = 0) { this.tone(2600 + (i % 5) * 120, 0.012, "sine", 0.009); }
  /** Notes are ready: three soft notes up. */
  sDone() { [660, 880, 1320].forEach((f, i) => this.tone(f, 0.5, "sine", 0.03, undefined, i * 0.09)); }

  /** Quill: a soft typewriter key. */
  qKey() { this.tone(900 + Math.random() * 300, 0.016, "square", 0.006); this.tone(160, 0.03, "sine", 0.02, 110); }
  /** Quill: carriage bell, end of a line or a finished rewrite. */
  qBell() { this.tone(2093, 0.9, "sine", 0.03); this.tone(3136, 0.5, "sine", 0.012, undefined, 0.01); }
  /** Quill: ink stamp for a tone choice. */
  qStamp() { this.tone(120, 0.12, "sine", 0.07, 60); this.sweep(900, 300, 0.07, 0.025); }
  /** Quill: sheet slides onto the desk. */
  qSheet() { this.sweep(500, 1900, 0.16, 0.022); this.tone(220, 0.08, "sine", 0.015, 160, 0.14); }
  /** Forge: hydraulic press coming down. */
  fPress() { this.tone(70, 0.35, "sine", 0.09, 38); this.sweep(260, 90, 0.3, 0.03); this.tone(2400, 0.04, "square", 0.012, undefined, 0.3); }
  /** Forge: metal clank when something locks in. */
  fClank() { this.tone(520, 0.12, "square", 0.018, 340); this.tone(1480, 0.08, "triangle", 0.015, undefined, 0.01); }
  /** Forge: ratchet tick while the crank turns. */
  fCrank(i = 0) { this.tone(1100 + (i % 4) * 90, 0.014, "square", 0.008); }
  /** Forge: finished, a bright double ding. */
  fDing() { this.tone(1568, 0.5, "sine", 0.035); this.tone(2093, 0.7, "sine", 0.03, undefined, 0.12); }
  /** Study: a card flipping over. */
  sFlip() { this.sweep(1200, 2800, 0.07, 0.02); this.tone(300, 0.05, "sine", 0.02, 220, 0.05); }
  /** Study: the prism clicking onto a face. */
  sSpin() { this.tone(1800, 0.018, "square", 0.007); this.tone(220, 0.04, "sine", 0.016, 160); }
  /** 32 values 0..1 for the meter. */
  bars(): Uint8Array {
    if (this.analyser && !this.muted) {
      const raw = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(raw);
      for (let i = 0; i < 32; i++) this.bins[i] = raw[Math.min(raw.length - 1, i + 1)];
    } else this.bins.fill(0);
    return this.bins;
  }
}

export const sfx = new Sfx();
