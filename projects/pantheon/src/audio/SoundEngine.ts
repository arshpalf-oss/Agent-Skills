/**
 * Pantheon sound engine — every effect is synthesised at runtime with the
 * Web Audio API, so the app ships zero audio files.
 *
 * Voices: tick · hover · click · open · close · success · error · type ·
 *         transfer · whoosh · chime, plus an ambient drone bed.
 *
 * Autoplay policy: the AudioContext is created lazily on the first user
 * gesture, and every voice is a no-op until that happens.
 */

type Voice =
  | "tick"
  | "hover"
  | "click"
  | "open"
  | "close"
  | "success"
  | "error"
  | "type"
  | "transfer"
  | "whoosh"
  | "chime";

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambient: { gain: GainNode; nodes: OscillatorNode[]; lfo: OscillatorNode } | null = null;
  private noise: AudioBuffer | null = null;

  enabled = true;
  ambientOn = false;
  volume = 0.5;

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
    this.master.gain.value = this.volume * 0.45;

    // gentle limiter so stacked voices never clip
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 12;
    comp.ratio.value = 6;
    comp.attack.value = 0.004;
    comp.release.value = 0.18;

    this.master.connect(comp);
    comp.connect(this.ctx.destination);
  }

  setVolume(v: number) {
    this.volume = Math.max(0, Math.min(1, v));
    if (this.master) this.master.gain.value = this.volume * 0.45;
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (!on) this.stopAmbient();
  }

  private get t() {
    return this.ctx ? this.ctx.currentTime : 0;
  }

  private noiseBuffer() {
    if (!this.ctx) return null;
    if (this.noise) return this.noise;
    const len = Math.floor(this.ctx.sampleRate * 1.2);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    this.noise = buf;
    return buf;
  }

  private blip(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    slideTo?: number,
    delay = 0,
  ) {
    if (!this.ctx || !this.master) return;
    const t0 = this.t + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private hit(dur: number, gain: number, hp: number, lp: number, delay = 0) {
    if (!this.ctx || !this.master) return;
    const buf = this.noiseBuffer();
    if (!buf) return;
    const t0 = this.t + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const hpf = this.ctx.createBiquadFilter();
    hpf.type = "highpass";
    hpf.frequency.value = hp;
    const lpf = this.ctx.createBiquadFilter();
    lpf.type = "lowpass";
    lpf.frequency.value = lp;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(hpf);
    hpf.connect(lpf);
    lpf.connect(g);
    g.connect(this.master);
    src.start(t0);
    src.stop(t0 + dur + 0.02);
  }

  play(voice: Voice) {
    if (!this.enabled) return;
    this.init();
    if (!this.ctx) return;

    switch (voice) {
      case "hover":
        this.blip(1180, 0.045, "sine", 0.018);
        break;
      case "tick":
        this.blip(740, 0.05, "triangle", 0.035);
        this.hit(0.02, 0.02, 2600, 7000);
        break;
      case "click":
        this.blip(300, 0.08, "sine", 0.06, 190);
        this.hit(0.03, 0.035, 1800, 5200);
        break;
      case "open":
        this.blip(220, 0.26, "sine", 0.05, 520);
        this.blip(660, 0.3, "triangle", 0.02, 990, 0.03);
        this.hit(0.12, 0.02, 900, 4200);
        break;
      case "close":
        this.blip(520, 0.22, "sine", 0.045, 180);
        this.hit(0.1, 0.018, 600, 3000);
        break;
      case "success":
        this.blip(523.25, 0.18, "sine", 0.05);
        this.blip(659.25, 0.2, "sine", 0.045, undefined, 0.07);
        this.blip(783.99, 0.34, "sine", 0.045, undefined, 0.14);
        this.blip(1046.5, 0.4, "triangle", 0.02, undefined, 0.2);
        break;
      case "error":
        this.blip(180, 0.16, "square", 0.035, 120);
        this.blip(150, 0.22, "sawtooth", 0.02, 96, 0.06);
        break;
      case "type":
        this.blip(1500 + Math.random() * 700, 0.018, "square", 0.014);
        this.hit(0.012, 0.012, 3200, 9000);
        break;
      case "transfer":
        this.blip(330, 0.3, "sine", 0.04, 1320);
        this.hit(0.16, 0.02, 1400, 6000);
        this.blip(880, 0.2, "triangle", 0.02, undefined, 0.16);
        break;
      case "whoosh":
        this.hit(0.34, 0.05, 320, 2600);
        this.blip(90, 0.34, "sine", 0.03, 200);
        break;
      case "chime":
        this.blip(880, 0.6, "sine", 0.03);
        this.blip(1320, 0.7, "sine", 0.018, undefined, 0.1);
        this.blip(1760, 0.8, "sine", 0.012, undefined, 0.2);
        break;
    }
  }

  startAmbient() {
    this.init();
    if (!this.ctx || !this.master || this.ambient) return;
    const t0 = this.t;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(0.055, t0 + 3);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 420;
    filter.Q.value = 2.4;

    const a = this.ctx.createOscillator();
    a.type = "sawtooth";
    a.frequency.value = 55;
    const b = this.ctx.createOscillator();
    b.type = "sine";
    b.frequency.value = 82.5;
    const c = this.ctx.createOscillator();
    c.type = "sine";
    c.frequency.value = 110.3;
    c.detune.value = 7;

    const lfo = this.ctx.createOscillator();
    lfo.type = "sine";
    lfo.frequency.value = 0.045;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = 190;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    a.connect(filter);
    b.connect(filter);
    c.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);

    a.start(t0);
    b.start(t0);
    c.start(t0);
    lfo.start(t0);

    this.ambient = { gain, nodes: [a, b, c], lfo };
  }

  stopAmbient() {
    if (!this.ambient || !this.ctx) return;
    const { gain, nodes, lfo } = this.ambient;
    const t0 = this.t;
    gain.gain.cancelScheduledValues(t0);
    gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4);
    nodes.forEach((n) => n.stop(t0 + 1.5));
    lfo.stop(t0 + 1.5);
    this.ambient = null;
  }

  toggleAmbient() {
    this.ambientOn = !this.ambientOn;
    if (this.ambientOn) {
      this.startAmbient();
      this.play("chime");
    } else {
      this.play("close");
      this.stopAmbient();
    }
    return this.ambientOn;
  }
}

export const sound = new SoundEngine();
export type { Voice };
