import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { Notice, Panel, PrimaryButton, Screen, ScreenHeader } from "@/components/cw/ui";
import { SoundMeter, isMicSupported, type MeterError } from "@/lib/audio/meter";
import { logSession } from "@/lib/store";

export const Route = createFileRoute("/tools/meter")({
  head: () => ({
    meta: [
      { title: "Sound Meter — Clearwater" },
      { name: "description", content: "View live microphone input level in relative decibels." },
      { property: "og:title", content: "Sound Meter — Clearwater" },
      { property: "og:description", content: "View live microphone input level." },
    ],
  }),
  component: Meter,
});

const ERRORS: Record<MeterError, string> = {
  unsupported: "Microphone access isn't supported here. Try Safari on iOS over HTTPS.",
  denied: "Microphone permission was denied. Enable it in your browser or iOS Settings, then try again.",
  "no-device": "No microphone was found on this device.",
  unknown: "The microphone couldn't be started.",
};

function Meter() {
  const [running, setRunning] = useState(false);
  const [db, setDb] = useState(-100);
  const [peak, setPeak] = useState(-100);
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState(true);
  const meter = useRef(new SoundMeter());
  const startedAt = useRef(0);

  useEffect(() => {
    setSupported(isMicSupported());
    const m = meter.current;
    return () => m.stop();
  }, []);

  const start = async () => {
    setError(null);
    setPeak(-100);
    try {
      await meter.current.start((v) => {
        setDb(v);
        setPeak((p) => Math.max(p, v));
      });
      startedAt.current = Date.now();
      setRunning(true);
    } catch (e) {
      setError(ERRORS[(e as { code?: MeterError }).code ?? "unknown"]);
    }
  };
  const stop = () => {
    meter.current.stop();
    setRunning(false);
    logSession({ tool: "Sound Meter", seconds: Math.round((Date.now() - startedAt.current) / 1000), outcome: "stopped", detail: `Peak ${peak.toFixed(0)} dBFS` });
  };

  const pct = Math.max(0, Math.min(100, ((db + 80) / 80) * 100));

  return (
    <Screen>
      <ScreenHeader back title="Sound Meter" subtitle="Live microphone input level" />
      {!supported && <Notice tone="error">{ERRORS.unsupported}</Notice>}
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="mt-3 space-y-5">
        <div className="text-center">
          <div className="font-display text-6xl font-semibold tabular-nums text-primary">{running ? db.toFixed(0) : "—"}</div>
          <div className="text-sm text-muted-foreground">dBFS (relative)</div>
        </div>
        <div className="h-4 overflow-hidden rounded-full bg-muted" role="meter" aria-valuemin={-80} aria-valuemax={0} aria-valuenow={Math.round(db)} aria-label="Input level">
          <div className="h-full rounded-full bg-water transition-[width] duration-75" style={{ width: `${running ? pct : 0}%` }} />
        </div>
        <div className="text-center text-sm text-muted-foreground">Peak: {running || peak > -100 ? `${peak.toFixed(0)} dBFS` : "—"}</div>
        {running ? (
          <PrimaryButton variant="danger" onClick={stop} className="w-full">
            <Square className="h-4 w-4" /> Stop
          </PrimaryButton>
        ) : (
          <PrimaryButton onClick={start} disabled={!supported} className="w-full">
            <Mic className="h-4 w-4" /> Start meter
          </PrimaryButton>
        )}
      </Panel>
      <p className="mt-4 text-xs text-muted-foreground">
        Microphone permission is requested only when you tap Start. Audio is processed on your device and never recorded. Readings are
        relative to the microphone's maximum, not a calibrated sound-pressure level.
      </p>
    </Screen>
  );
}
