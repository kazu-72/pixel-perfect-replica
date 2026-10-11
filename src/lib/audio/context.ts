// Shared Web Audio context. Swap this module for a native bridge (e.g. a Capacitor plugin) later.
type AudioCtor = typeof AudioContext;
export type AudioSessionType = "playback" | "play-and-record" | "auto";

let ctx: AudioContext | null = null;
const interruptListeners = new Set<() => void>();
let routeWatching = false;

function getCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function isAudioSupported(): boolean {
  return getCtor() !== null;
}

/**
 * Hint the iOS audio session type (Safari/WKWebView 17+). "playback" lets tones play with the
 * silent switch on; the native app also sets AVAudioSession .playback at launch.
 */
export function setAudioSessionType(type: AudioSessionType) {
  if (typeof navigator === "undefined") return;
  const session = (navigator as unknown as { audioSession?: { type: string } }).audioSession;
  if (!session) return;
  try {
    session.type = type;
  } catch {
    /* unsupported value */
  }
}

/** Fires when the system interrupts audio (call, Siri, alarm) or the output route changes. */
export function onAudioInterrupted(cb: () => void): () => void {
  interruptListeners.add(cb);
  return () => interruptListeners.delete(cb);
}

function emitInterrupted() {
  interruptListeners.forEach((cb) => cb());
}

function watchRoute() {
  if (routeWatching || typeof navigator === "undefined" || !navigator.mediaDevices?.addEventListener) return;
  routeWatching = true;
  navigator.mediaDevices.addEventListener("devicechange", emitInterrupted);
}

/** Must be called from a user gesture on iOS so audio can start. */
export async function getAudioContext(): Promise<AudioContext> {
  const Ctor = getCtor();
  if (!Ctor) throw new Error("Web Audio is not supported in this browser.");
  if (!ctx) {
    setAudioSessionType("playback");
    ctx = new Ctor();
    const c = ctx;
    // WebKit reports "interrupted"; other engines may report "suspended" when the system takes audio.
    c.addEventListener("statechange", () => {
      if ((c.state as string) !== "running") emitInterrupted();
    });
    watchRoute();
  }
  if (ctx.state !== "running") {
    try {
      await ctx.resume();
    } catch {
      throw new Error("Audio is currently unavailable. Try again in a moment.");
    }
  }
  return ctx;
}
