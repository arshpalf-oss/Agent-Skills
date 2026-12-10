/**
 * Pantheon sound engine, v2 — every world has its own instrument.
 *
 *   scout  · sonar       sine pings, long tails, delay echo
 *   quill  · pen & paper filter-noise nib scratches, page turns
 *   forge  · foundry     hammer thuds, hydraulic hiss, metal ring
 *   kronos · chronograph mechanical ticks, gong
 *   study  · field kit   pencil on paper, page flips, marimba
 *   atlas  · card index  card flips, slip rustle, soft ding
 *
 * Same semantic API in every world (hover/tick/click/open/close/success/
 * error/type/transfer/whoosh), different synthesis. Zero audio files.
 */

export type World = "home" | "scout" | "quill" | "forge" | "kronos" | "study" | "atlas";
export type Voice =
  | "hover" | "tick" | "click" | "open" | "close"
  | "success" | "error" | "type" | "transfer" | "whoosh" | "chime";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private ambient: { gain: GainNode; nodes: (OscillatorNode | AudioBufferSourceNode)[] } | null = null;
  private verb: GainNode | null = null;

  enabled = true;
  ambientOn = false;
  volume = 0.5;
  world: World = "home";

  init() {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const Ctor =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.volume * 0.5;
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 14;
    comp.ratio.value = 8;
    comp.attack.value = 0.003;
    comp.release.value = 0.2;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);

    // a generated impulse — 2.6 s of dark hall. no audio files.
    const len = Math.floor(this.ctx.sampleRate * 2.6);
    const imp = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = imp.getChannelData(c);
      for (let i = 0; i < len; i++) {
        const t = i / len;
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 3.2) * (c ? 0.92 : 1);
      }
    }
    const conv = this.ctx.createConvolver();
    conv.buffer = imp;
    const wet = this.ctx.createGain();
    wet.gain.value = 0.5;
    this.verb = this.ctx.createGain();
    this.verb.connect(conv);
    conv.connect(wet);
    wet.connect(comp);
  }

  /** play a voice in another world without disturbing the ambient bed */
  preview(w: World, voice: Voice) {
    if (!this.enabled) return;
    const prev = this.world;
    this.world = w;
    this.play(voice);
    this.world = prev;
  }

  setWorld(w: World) {
    this.world = w;
    if (this.ambientOn) {
      this.stopAmbient();
      this.startAmbient();
    }
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume * 0.5;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) this.stopAmbient();
  }

  private get t() { return this.ctx ? this.ctx.currentTime : 0; }

  private noiseBuffer() {
    if (!this.ctx) return null;
    if (this.noise) return this.noise;
    const len = Math.floor(this.ctx.sampleRate * 1.5);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return buf;
  }

  /** pitched blip */
  private tone(
    freq: number, dur: number, type: OscillatorType, gain: number,
    slideTo?: number, delay = 0, detune = 0,
  ) {
    if (!this.ctx || !this.master) return;
    const t0 = this.t + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.detune.value = detune;
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(18, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    if (this.verb) {
      const send = this.ctx.createGain();
      send.gain.value = 0.34;
      g.connect(send);
      send.connect(this.verb);
    }
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  /** filtered noise burst: paper, hiss, scratch, hammer body */
  private noiseHit(
    dur: number, gain: number, type: BiquadFilterType, f0: number, f1?: number,
    delay = 0, q = 1,
  ) {
    if (!this.ctx || !this.master) return;
    const buf = this.noiseBuffer();
    if (!buf) return;
    const t0 = this.t + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(f0, t0);
    if (f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t0 + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f);
    f.connect(g);
    g.connect(this.master);
    if (this.verb) {
      const send = this.ctx.createGain();
      send.gain.value = 0.3;
      g.connect(send);
      send.connect(this.verb);
    }
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  /** the room-change gesture: air rising, a low impact, a bell left hanging */
  portal(depth = 1) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const t0 = this.t;
    this.noiseHit(0.62 * depth, 0.03, "bandpass", 240, 5200, 0, 1.1);
    this.tone(110, 0.9 * depth, "sine", 0.05, 55, 0.5);
    this.tone(220, 0.5, "triangle", 0.014, 440, 0.52);
    this.tone(1318, 1.6, "sine", 0.016, undefined, 0.62);
    this.tone(1760, 1.4, "sine", 0.009, undefined, 0.68);
    void t0;
  }

  play(voice: Voice) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;
    const w = this.world;

    if (w === "scout") {
      switch (voice) {
        case "hover": this.tone(1760, 0.04, "sine", 0.012); break;
        case "tick": this.tone(2400, 0.03, "square", 0.012); this.tone(2400, 0.18, "sine", 0.02, undefined, 0.045); break;
        case "click": this.tone(1320, 0.5, "sine", 0.05, 880); this.tone(1320, 0.4, "sine", 0.02, 880, 0.16); break;
        case "open": this.tone(420, 0.34, "sine", 0.05, 1680); this.noiseHit(0.2, 0.012, "highpass", 2600, 8000); break;
        case "close": this.tone(1500, 0.3, "sine", 0.04, 320); break;
        case "success": this.tone(880, 0.6, "sine", 0.045); this.tone(1320, 0.55, "sine", 0.028, undefined, 0.1); this.tone(880, 0.4, "sine", 0.012, undefined, 0.32); break;
        case "error": this.tone(140, 0.22, "square", 0.03, 92); break;
        case "type": this.tone(2800, 0.012, "square", 0.008); break;
        case "transfer": this.tone(620, 0.4, "sine", 0.035, 2100); this.tone(620, 0.3, "sine", 0.012, 2100, 0.2); break;
        case "whoosh": this.noiseHit(0.42, 0.035, "bandpass", 3200, 320, 0, 1.4); break;
        case "chime": this.tone(1046, 1.1, "sine", 0.03); this.tone(1568, 0.9, "sine", 0.018, undefined, 0.14); break;
      }
      return;
    }

    if (w === "quill") {
      switch (voice) {
        case "hover": this.noiseHit(0.03, 0.008, "bandpass", 2600, undefined, 0, 2); break;
        case "tick": this.noiseHit(0.045, 0.016, "bandpass", 2200, 3400, 0, 2.4); break;
        case "click": this.noiseHit(0.05, 0.022, "bandpass", 2600, 3200, 0, 2); this.tone(320, 0.06, "sine", 0.014); break;
        case "open": this.noiseHit(0.3, 0.024, "lowpass", 3400, 700, 0, 0.9); this.tone(180, 0.16, "sine", 0.02); break;
        case "close": this.noiseHit(0.24, 0.02, "lowpass", 2400, 500, 0, 0.9); break;
        case "success": this.tone(659.25, 0.9, "sine", 0.026); this.tone(987.77, 0.7, "sine", 0.014, undefined, 0.09); break;
        case "error": this.tone(196, 0.18, "sine", 0.028, 150); this.noiseHit(0.06, 0.012, "lowpass", 900); break;
        case "type": this.noiseHit(0.028, 0.014, "bandpass", 2400 + Math.random() * 900, undefined, 0, 2.6); break;
        case "transfer": this.noiseHit(0.26, 0.02, "lowpass", 3000, 900, 0, 0.8); this.tone(523, 0.4, "sine", 0.016, undefined, 0.06); break;
        case "whoosh": this.noiseHit(0.5, 0.03, "lowpass", 3800, 400, 0, 0.7); break;
        case "chime": this.tone(784, 1.2, "sine", 0.022); break;
      }
      return;
    }

    if (w === "forge") {
      switch (voice) {
        case "hover": this.tone(70, 0.05, "sine", 0.03); break;
        case "tick": this.tone(92, 0.06, "sine", 0.05, 60); this.noiseHit(0.03, 0.02, "highpass", 1800); break;
        case "click": this.tone(84, 0.16, "sine", 0.07, 52); this.noiseHit(0.09, 0.035, "bandpass", 1500, 700, 0, 1.6); this.tone(1180, 0.22, "triangle", 0.012); break;
        case "open": this.noiseHit(0.4, 0.03, "highpass", 900, 5200, 0, 0.7); this.tone(64, 0.3, "sine", 0.06, 42); break;
        case "close": this.tone(60, 0.26, "sine", 0.05, 40); this.noiseHit(0.14, 0.02, "lowpass", 800); break;
        case "success": this.tone(96, 0.3, "sine", 0.06, 60); this.tone(1240, 0.9, "triangle", 0.016); this.tone(1860, 0.7, "sine", 0.008); break;
        case "error": this.tone(48, 0.4, "sawtooth", 0.035, 34); break;
        case "type": this.tone(160, 0.03, "square", 0.014); this.noiseHit(0.015, 0.014, "highpass", 3000); break;
        case "transfer": this.tone(72, 0.34, "sine", 0.06, 44); this.noiseHit(0.3, 0.024, "highpass", 700, 4200); break;
        case "whoosh": this.noiseHit(0.5, 0.045, "lowpass", 3200, 240, 0, 0.8); break;
        case "chime": this.tone(1568, 0.8, "triangle", 0.014); break;
      }
      return;
    }

    if (w === "kronos") {
      switch (voice) {
        case "hover": this.tone(3000, 0.012, "square", 0.006); break;
        case "tick": this.tone(2200, 0.014, "square", 0.012); this.noiseHit(0.012, 0.012, "highpass", 4000); break;
        case "click": this.tone(1800, 0.02, "square", 0.012); this.tone(900, 0.3, "sine", 0.03, 880, 0.02); break;
        case "open": this.tone(392, 1.4, "sine", 0.03); this.tone(587.33, 1.2, "sine", 0.018, undefined, 0.05); break;
        case "close": this.tone(2800, 0.012, "square", 0.01); this.tone(700, 0.5, "sine", 0.02, 460); break;
        case "success": this.tone(196, 2.2, "sine", 0.05); this.tone(294, 1.9, "sine", 0.022, undefined, 0.03); this.tone(392, 1.6, "sine", 0.012, undefined, 0.07); break;
        case "error": this.tone(2400, 0.02, "square", 0.012); this.tone(1800, 0.02, "square", 0.01, undefined, 0.09); break;
        case "type": this.tone(2600, 0.01, "square", 0.006); break;
        case "transfer": this.tone(3000, 0.012, "square", 0.01); this.tone(880, 0.8, "sine", 0.026, undefined, 0.06); break;
        case "whoosh": this.noiseHit(0.4, 0.02, "bandpass", 1400, 5000, 0, 1.2); break;
        case "chime": this.tone(1318, 1.6, "sine", 0.02); break;
      }
      return;
    }

    if (w === "study") {
      switch (voice) {
        case "hover": this.noiseHit(0.02, 0.008, "bandpass", 3400, undefined, 0, 3); break;
        case "tick": this.noiseHit(0.05, 0.016, "bandpass", 3000, 4200, 0, 2.6); break;
        case "click": this.noiseHit(0.06, 0.02, "bandpass", 2800, 3600, 0, 2.2); this.tone(523.25, 0.3, "sine", 0.012); break;
        case "open": this.noiseHit(0.3, 0.022, "lowpass", 3600, 800, 0, 0.8); this.tone(392, 0.4, "sine", 0.016, undefined, 0.04); break;
        case "close": this.noiseHit(0.22, 0.016, "lowpass", 2600, 600, 0, 0.8); break;
        case "success": this.tone(523.25, 0.34, "sine", 0.03); this.tone(783.99, 0.42, "sine", 0.022, undefined, 0.09); this.tone(1046.5, 0.5, "sine", 0.012, undefined, 0.17); break;
        case "error": this.noiseHit(0.05, 0.014, "lowpass", 700); break;
        case "type": this.noiseHit(0.024, 0.012, "bandpass", 3200, undefined, 0, 3); break;
        case "transfer": this.noiseHit(0.3, 0.018, "lowpass", 3200, 900, 0, 0.8); this.tone(659.25, 0.36, "sine", 0.018, undefined, 0.05); break;
        case "whoosh": this.noiseHit(0.46, 0.026, "lowpass", 3400, 500, 0, 0.7); break;
        case "chime": this.tone(880, 0.9, "sine", 0.02); break;
      }
      return;
    }

    if (w === "atlas") {
      switch (voice) {
        case "hover": this.noiseHit(0.02, 0.007, "bandpass", 2000, undefined, 0, 2); break;
        case "tick": this.noiseHit(0.04, 0.014, "bandpass", 1800, 2600, 0, 2); break;
        case "click": this.noiseHit(0.07, 0.02, "lowpass", 2600, 1200, 0, 0.9); this.tone(440, 0.12, "sine", 0.012); break;
        case "open": this.noiseHit(0.26, 0.02, "bandpass", 2400, 900, 0, 0.9); this.tone(660, 0.4, "sine", 0.016, undefined, 0.05); break;
        case "close": this.noiseHit(0.18, 0.014, "lowpass", 1800); break;
        case "success": this.tone(880, 0.7, "sine", 0.026); this.tone(1174.66, 0.5, "sine", 0.014, undefined, 0.08); break;
        case "error": this.tone(220, 0.14, "sine", 0.024, 170); break;
        case "type": this.noiseHit(0.02, 0.011, "bandpass", 2200, undefined, 0, 2.4); break;
        case "transfer": this.noiseHit(0.24, 0.018, "lowpass", 2800, 1000, 0, 0.8); this.tone(587, 0.34, "sine", 0.014, undefined, 0.04); break;
        case "whoosh": this.noiseHit(0.42, 0.024, "lowpass", 3000, 600, 0, 0.7); break;
        case "chime": this.tone(1046, 1.0, "sine", 0.018); break;
      }
      return;
    }

    /* home · observatory — airy bells over a low floor */
    switch (voice) {
      case "hover": this.tone(2100, 0.05, "sine", 0.008); break;
      case "tick": this.tone(1400, 0.09, "sine", 0.016); break;
      case "click": this.tone(660, 0.4, "sine", 0.028, 990); break;
      case "open": this.tone(220, 0.7, "sine", 0.03, 660); this.tone(1320, 0.9, "sine", 0.012, undefined, 0.08); break;
      case "close": this.tone(660, 0.5, "sine", 0.024, 220); break;
      case "success": this.tone(523, 0.7, "sine", 0.03); this.tone(659, 0.8, "sine", 0.02, undefined, 0.08); this.tone(784, 1.1, "sine", 0.014, undefined, 0.16); break;
      case "error": this.tone(160, 0.22, "sine", 0.026, 110); break;
      case "type": this.tone(1900, 0.014, "sine", 0.006); break;
      case "transfer": this.tone(440, 0.6, "sine", 0.026, 1320); this.tone(1760, 0.5, "sine", 0.01, undefined, 0.12); break;
      case "whoosh": this.noiseHit(0.55, 0.024, "bandpass", 900, 3600, 0, 0.9); break;
      case "chime": this.tone(1046, 1.4, "sine", 0.02); this.tone(1568, 1.1, "sine", 0.01, undefined, 0.1); break;
    }
  }

  /* ── ambient beds, one per world ─────────────────────────── */

  startAmbient() {
    this.init();
    if (!this.ctx || !this.master || this.ambient) return;
    const t0 = this.t;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.045, t0 + 3);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 380;
    filter.Q.value = 2;

    const nodes: OscillatorNode[] = [];
    const freqs: Record<World, number[]> = {
      home: [55, 82.5, 110],
      scout: [110, 165, 220.5],
      quill: [65.4, 98, 130.8],
      forge: [41.2, 55, 61.7],
      kronos: [73.4, 110, 146.8],
      study: [87.3, 130.8, 174.6],
      atlas: [58.3, 87.3, 116.5],
    };
    freqs[this.world].forEach((f, i) => {
      const o = this.ctx!.createOscillator();
      o.type = i === 0 ? "sawtooth" : "sine";
      o.frequency.value = f;
      o.detune.value = i * 6;
      o.connect(filter);
      o.start(t0);
      nodes.push(o);
    });

    // slow LFO on the filter so the bed breathes
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = this.world === "forge" ? 0.9 : 0.05;
    const lg = this.ctx.createGain();
    lg.gain.value = this.world === "forge" ? 60 : 140;
    lfo.connect(lg);
    lg.connect(filter.frequency);
    lfo.start(t0);
    nodes.push(lfo);

    filter.connect(gain);
    gain.connect(this.master);
    this.ambient = { gain, nodes };
  }

  stopAmbient() {
    if (!this.ambient || !this.ctx) return;
    const { gain, nodes } = this.ambient;
    const t0 = this.t;
    gain.gain.cancelScheduledValues(t0);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.2);
    nodes.forEach((n) => n.stop(t0 + 1.3));
    this.ambient = null;
  }

  toggleAmbient() {
    this.ambientOn = !this.ambientOn;
    if (this.ambientOn) { this.startAmbient(); this.play("chime"); }
    else { this.play("close"); this.stopAmbient(); }
    return this.ambientOn;
  }
}

export const sound = new SoundEngine();
