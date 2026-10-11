import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Speaker, AudioWaveform, Gauge, Square, ChevronRight } from "lucide-react";
import { Wordmark } from "@/components/cw/Brand";
import { EjectButton } from "@/components/cw/EjectButton";
import { Notice, PrimaryButton, Screen, Segmented } from "@/components/cw/ui";
import { useCountdown } from "@/hooks/use-countdown";
import { TonePlayer, EJECT_FREQUENCY_HZ } from "@/lib/audio/tone";
import { isAudioSupported, onAudioInterrupted } from "@/lib/audio/context";
import { logSession, useSettings } from "@/lib/store";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Clearwater — Your speaker care toolkit" },
      { name: "description", content: "Play a low-frequency tone, test speakers, generate tones and measure sound levels." },
      { property: "og:title", content: "Clearwater — Your speaker care toolkit" },
      { property: "og:description", content: "A calm, simple audio utility for caring for your phone speaker." },
    ],
  }),
  component: Home,
});

const DURATIONS = [15, 30, 60] as const;

function Home() {
  const [settings] = useSettings();
  const [duration, setDuration] = useState<15 | 30 | 60>(30);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const [sysMsg, setSysMsg] = useState<string | null>(null);
  const player = useRef(new TonePlayer());

  useEffect(() => setDuration(settings.defaultDuration), [settings.defaultDuration]);
  useEffect(() => setSupported(isAudioSupported()), []);

  const cd = useCountdown(duration, () => {
    player.current.stop();
    logSession({ tool: "Water Eject", seconds: duration, outcome: "completed", detail: `${EJECT_FREQUENCY_HZ} Hz tone` });
  });

  // Track an unfinished session so leaving the screen can record it as stopped.
  const live = useRef({ busy: false, elapsedMs: 0 });
  live.current = { busy: cd.state === "running" || cd.state === "paused", elapsedMs: cd.elapsedMs };

  // Stop sound when leaving the screen or backgrounding the app.
  useEffect(() => {
    const p = player.current;
    const onHide = () => {
      if (document.hidden && p.playing) {
        p.stop();
        cd.pause();
      }
    };
    document.addEventListener("visibilitychange", onHide);
    // A call, Siri, alarm or headphone change pauses the session; the user resumes manually.
    const offInterrupt = onAudioInterrupted(() => {
      if (!p.playing) return;
      p.stop();
      cd.pause();
      setSysMsg("Paused by the system (call, alarm or audio output change). Tap Resume to continue.");
    });
    return () => {
      offInterrupt();
      document.removeEventListener("visibilitychange", onHide);
      p.stop();
      if (live.current.busy) {
        logSession({ tool: "Water Eject", seconds: Math.round(live.current.elapsedMs / 1000), outcome: "stopped", detail: `${EJECT_FREQUENCY_HZ} Hz tone` });
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const play = async () => {
    setError(null);
    setSysMsg(null);
    try {
      await player.current.start({ frequency: EJECT_FREQUENCY_HZ, volume: settings.volume });
      return true;
    } catch (e) {
      setError((e as Error).message || "Could not start audio.");
      return false;
    }
  };

  const press = async () => {
    if (cd.state === "running") {
      player.current.stop();
      cd.pause();
    } else if (cd.state === "paused") {
      if (await play()) cd.resume();
    } else {
      if (await play()) cd.start();
    }
  };

  const stop = () => {
    const secs = Math.round(cd.elapsedMs / 1000);
    player.current.stop();
    cd.reset();
    logSession({ tool: "Water Eject", seconds: secs, outcome: "stopped", detail: `${EJECT_FREQUENCY_HZ} Hz tone` });
  };

  const busy = cd.state === "running" || cd.state === "paused";

  return (
    <Screen>
      <header className="mb-6">
        <Wordmark />
        <p className="mt-1 text-sm text-muted-foreground">Your speaker care toolkit</p>
      </header>

      {!supported && <Notice tone="error">Audio playback isn't supported in this browser.</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      {sysMsg && <Notice>{sysMsg}</Notice>}

      <EjectButton state={cd.state} remainingMs={cd.remainingMs} totalMs={duration * 1000} onPress={press} />

      <p className="mt-2 text-center text-xs text-muted-foreground" aria-live="polite">
        {cd.state === "running" && `Playing a ${EJECT_FREQUENCY_HZ} Hz tone`}
        {cd.state === "paused" && "Paused — sound is off"}
        {cd.state === "done" && "Session finished. Tone played for the full duration."}
        {cd.state === "idle" && "Place the phone speaker facing down, then tap to start."}
      </p>

      <div className="mt-5 space-y-3">
        <Segmented label="Duration" value={duration} options={DURATIONS} onChange={setDuration} disabled={busy} format={(v) => `${v}s`} />
        {busy && (
          <PrimaryButton variant="danger" onClick={stop} className="w-full">
            <Square className="h-4 w-4" /> Stop
          </PrimaryButton>
        )}
      </div>

      <div className="mt-8 space-y-3">
        <ToolCard to="/tools/speaker-test" icon={Speaker} title="Speaker Test" text="Check left, right and both channels" />
        <ToolCard to="/tools/tone" icon={AudioWaveform} title="Tone Generator" text="Play any frequency from 20 Hz to 20 kHz" />
        <ToolCard to="/tools/meter" icon={Gauge} title="Sound Meter" text="See live microphone input level" />
      </div>

      <div className="mt-6">
        <Notice>
          Use moderate volume. Very loud tones can be uncomfortable and may stress small speakers. This tool plays sound only — it can't
          confirm that water has been removed.
        </Notice>
      </div>
    </Screen>
  );
}

export function ToolCard({
  to,
  icon: Icon,
  title,
  text,
}: {
  to: "/tools/speaker-test" | "/tools/tone" | "/tools/meter";
  icon: typeof Speaker;
  title: string;
  text: string;
}) {
  return (
    <Link to={to} className="flex min-h-16 items-center gap-4 rounded-3xl border border-border bg-card p-4 transition-colors active:bg-secondary">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-primary/15 text-primary">
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className="block truncate text-sm text-muted-foreground">{text}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" />
    </Link>
  );
}
