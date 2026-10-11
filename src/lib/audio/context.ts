// Shared Web Audio context. Swap this module for a native bridge (e.g. a Capacitor plugin) later.
type AudioCtor = typeof AudioContext;

let ctx: AudioContext | null = null;

function getCtor(): AudioCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
  return w.AudioContext ?? w.webkitAudioContext ?? null;
}

export function isAudioSupported(): boolean {
  return getCtor() !== null;
}

/** Must be called from a user gesture on iOS so audio can start. */
export async function getAudioContext(): Promise<AudioContext> {
  const Ctor = getCtor();
  if (!Ctor) throw new Error("Web Audio is not supported in this browser.");
  if (!ctx) ctx = new Ctor();
  if (ctx.state === "suspended") await ctx.resume();
  return ctx;
}
