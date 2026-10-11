import { getAudioContext } from "./context";

export type Waveform = "sine" | "square" | "triangle" | "sawtooth";

export interface ToneOptions {
  frequency: number;
  volume: number; // 0..1
  waveform?: Waveform;
  pan?: number; // -1 left, 0 center, 1 right
}

/** A single controllable tone. One instance = one playing voice. */
export class TonePlayer {
  private osc: OscillatorNode | null = null;
  private gain: GainNode | null = null;
  private panner: StereoPannerNode | null = null;
  private ctx: AudioContext | null = null;

  get playing() {
    return this.osc !== null;
  }

  async start(opts: ToneOptions) {
    this.stop();
    const ctx = await getAudioContext();
    this.ctx = ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = opts.waveform ?? "sine";
    osc.frequency.value = opts.frequency;
    gain.gain.setValueAtTime(0, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(clamp(opts.volume), ctx.currentTime + 0.05);
    let node: AudioNode = osc;
    osc.connect(gain);
    node = gain;
    if (typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = opts.pan ?? 0;
      gain.connect(p);
      node = p;
      this.panner = p;
    }
    node.connect(ctx.destination);
    osc.start();
    this.osc = osc;
    this.gain = gain;
  }

  setFrequency(hz: number) {
    if (this.osc && this.ctx) this.osc.frequency.setTargetAtTime(hz, this.ctx.currentTime, 0.02);
  }
  setVolume(v: number) {
    if (this.gain && this.ctx) this.gain.gain.setTargetAtTime(clamp(v), this.ctx.currentTime, 0.02);
  }
  setWaveform(w: Waveform) {
    if (this.osc) this.osc.type = w;
  }

  stop() {
    const { osc, gain, panner, ctx } = this;
    this.osc = this.gain = this.panner = null;
    if (!osc || !gain || !ctx) return;
    const t = ctx.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(gain.gain.value, t);
    gain.gain.linearRampToValueAtTime(0, t + 0.04);
    try {
      osc.stop(t + 0.05);
    } catch {
      /* already stopped */
    }
    osc.onended = () => {
      osc.disconnect();
      gain.disconnect();
      panner?.disconnect();
    };
  }
}

function clamp(v: number) {
  return Math.max(0, Math.min(1, v));
}

/** Low-frequency tone commonly used by water-eject style apps. */
export const EJECT_FREQUENCY_HZ = 165;
