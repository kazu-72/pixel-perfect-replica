import { getAudioContext, setAudioSessionType } from "./context";

export type MeterError = "unsupported" | "denied" | "no-device" | "unknown";

export function isMicSupported() {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

/** Microphone level meter. Reports relative dBFS (not calibrated SPL). */
export class SoundMeter {
  private stream: MediaStream | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private analyser: AnalyserNode | null = null;
  private raf = 0;

  async start(onLevel: (dbfs: number) => void) {
    if (!isMicSupported()) throw toErr("unsupported");
    // Create/resume the audio context while still inside the user's tap (required on iOS).
    const ctx = await getAudioContext();
    setAudioSessionType("play-and-record");
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      });
    } catch (e) {
      setAudioSessionType("playback");
      const name = (e as DOMException)?.name;
      if (name === "NotAllowedError" || name === "SecurityError") throw toErr("denied");
      if (name === "NotFoundError") throw toErr("no-device");
      throw toErr("unknown");
    }
    this.source = ctx.createMediaStreamSource(this.stream);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.source.connect(this.analyser);
    const buf = new Float32Array(this.analyser.fftSize);
    const tick = () => {
      if (!this.analyser) return;
      this.analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (let i = 0; i < buf.length; i++) { const s = buf[i] ?? 0; sum += s * s; }
      const rms = Math.sqrt(sum / buf.length);
      onLevel(Math.max(-100, 20 * Math.log10(rms || 1e-10)));
      this.raf = requestAnimationFrame(tick);
    };
    tick();
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.source?.disconnect();
    this.analyser?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = null;
    this.source = null;
    this.analyser = null;
    setAudioSessionType("playback");
  }
}

function toErr(code: MeterError) {
  const e = new Error(code) as Error & { code: MeterError };
  e.code = code;
  return e;
}
