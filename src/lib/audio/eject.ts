import { getAudioContext } from "./context";

export type EjectMode = "standard" | "pulse" | "sweep";

/** Audio parameters per mode (documented so a native bridge can reproduce them). */
export const EJECT_MODES = {
  standard: { label: "Standard Eject", hz: 165, fadeIn: 0.3, fadeOut: 0.3 },
  pulse: { label: "Pulse Eject", hz: 165, on: 0.5, off: 0.25, ramp: 0.02 },
  sweep: { label: "Frequency Sweep", fromHz: 150, toHz: 300, halfCycle: 4, fadeIn: 0.3, fadeOut: 0.3 },
} as const;

/** Peak level before the limiter: near full scale, but leaves headroom so the sine never clips. */
const PEAK = 0.9;

/**
 * Plays one water-eject session. Only one voice ever exists: start() stops any previous one.
 * The whole envelope is scheduled on the audio clock up front, so no JS timers keep running.
 */
export class EjectPlayer {
  private ctx: AudioContext | null = null;
  private osc: OscillatorNode | null = null;
  private env: GainNode | null = null;
  private nodes: AudioNode[] = [];

  get playing() {
    return this.osc !== null;
  }

  async start(mode: EjectMode, seconds: number, level: number) {
    this.stop();
    const ctx = await getAudioContext();
    this.ctx = ctx;
    const t0 = ctx.currentTime + 0.01;
    const end = t0 + Math.max(0.5, seconds);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    const env = ctx.createGain();
    const lvl = ctx.createGain();
    lvl.gain.value = Math.max(0, Math.min(1, level)) * PEAK;
    // Safety limiter: catches any overshoot instead of hard digital clipping.
    const lim = ctx.createDynamicsCompressor();
    lim.threshold.value = -1;
    lim.knee.value = 0;
    lim.ratio.value = 20;
    lim.attack.value = 0.003;
    lim.release.value = 0.1;
    osc.connect(env).connect(lvl).connect(lim).connect(ctx.destination);

    const g = env.gain;
    g.setValueAtTime(0, t0);
    if (mode === "standard") {
      const m = EJECT_MODES.standard;
      osc.frequency.setValueAtTime(m.hz, t0);
      g.linearRampToValueAtTime(1, t0 + m.fadeIn);
      g.setValueAtTime(1, end - m.fadeOut);
      g.linearRampToValueAtTime(0, end);
    } else if (mode === "pulse") {
      const m = EJECT_MODES.pulse;
      osc.frequency.setValueAtTime(m.hz, t0);
      for (let t = t0; t + m.on <= end; t += m.on + m.off) {
        g.setValueAtTime(0, t);
        g.linearRampToValueAtTime(1, t + m.ramp);
        g.setValueAtTime(1, t + m.on - m.ramp);
        g.linearRampToValueAtTime(0, t + m.on);
      }
    } else {
      const m = EJECT_MODES.sweep;
      const f = osc.frequency;
      f.setValueAtTime(m.fromHz, t0);
      let up = true;
      for (let t = t0; t < end; t += m.halfCycle) {
        f.exponentialRampToValueAtTime(up ? m.toHz : m.fromHz, Math.min(t + m.halfCycle, end));
        up = !up;
      }
      g.linearRampToValueAtTime(1, t0 + m.fadeIn);
      g.setValueAtTime(1, end - m.fadeOut);
      g.linearRampToValueAtTime(0, end);
    }

    osc.start(t0);
    osc.stop(end + 0.05);
    osc.onended = () => {
      if (this.osc === osc) this.osc = null;
      [osc, env, lvl, lim].forEach((n) => n.disconnect());
    };
    this.osc = osc;
    this.env = env;
    this.nodes = [lvl, lim];
  }

  /** Silences within ~40 ms (short ramp avoids a click). */
  stop() {
    const { osc, env, ctx } = this;
    this.osc = this.env = null;
    this.nodes = [];
    if (!osc || !env || !ctx) return;
    const t = ctx.currentTime;
    env.gain.cancelScheduledValues(t);
    env.gain.setValueAtTime(env.gain.value, t);
    env.gain.linearRampToValueAtTime(0, t + 0.03);
    try {
      osc.stop(t + 0.04);
    } catch {
      /* already stopped */
    }
  }
}
