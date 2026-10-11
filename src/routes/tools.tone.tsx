import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Play, Square } from "lucide-react";
import { Notice, Panel, PrimaryButton, Screen, ScreenHeader, Segmented } from "@/components/cw/ui";
import { Slider } from "@/components/ui/slider";
import { TonePlayer, type Waveform } from "@/lib/audio/tone";
import { onAudioInterrupted } from "@/lib/audio/context";
import { logSession, useSettings } from "@/lib/store";

export const Route = createFileRoute("/tools/tone")({
  head: () => ({
    meta: [
      { title: "Tone Generator — Clearwater" },
      { name: "description", content: "Generate sine, square, triangle or sawtooth tones from 20 Hz to 20 kHz." },
      { property: "og:title", content: "Tone Generator — Clearwater" },
      { property: "og:description", content: "Generate tones from 20 Hz to 20 kHz." },
    ],
  }),
  component: ToneGen,
});

const WAVES = ["sine", "square", "triangle", "sawtooth"] as const;
const PRESETS = [100, 165, 440, 1000, 5000];
// Logarithmic slider mapping: 0..1000 -> 20..20000 Hz
const toHz = (v: number) => Math.round(20 * Math.pow(1000, v / 1000));
const fromHz = (hz: number) => (Math.log(hz / 20) / Math.log(1000)) * 1000;

function ToneGen() {
  const [settings] = useSettings();
  const [hz, setHz] = useState(440);
  const [wave, setWave] = useState<Waveform>("sine");
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const player = useRef(new TonePlayer());
  const startedAt = useRef(0);

  useEffect(() => {
    const p = player.current;
    const off = onAudioInterrupted(() => {
      if (!p.playing) return;
      p.stop();
      setPlaying(false);
      setError("Stopped by the system (call, alarm or audio output change).");
    });
    return () => {
      off();
      p.stop();
    };
  }, []);

  const toggle = async () => {
    if (playing) {
      player.current.stop();
      setPlaying(false);
      logSession({ tool: "Tone Generator", seconds: Math.round((Date.now() - startedAt.current) / 1000), outcome: "stopped", detail: `${hz} Hz ${wave}` });
      return;
    }
    setError(null);
    try {
      await player.current.start({ frequency: hz, volume: settings.volume * (wave === "sine" ? 1 : 0.5), waveform: wave });
      startedAt.current = Date.now();
      setPlaying(true);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const changeHz = (v: number) => {
    setHz(v);
    player.current.setFrequency(v);
  };

  return (
    <Screen>
      <ScreenHeader back title="Tone Generator" subtitle="Sweep or pick a frequency" />
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="mt-3 space-y-6">
        <div className="text-center">
          <div className="font-display text-6xl font-semibold tabular-nums text-primary">{hz.toLocaleString()}</div>
          <div className="text-sm text-muted-foreground">Hz</div>
        </div>
        <Slider aria-label="Frequency" min={0} max={1000} step={1} value={[fromHz(hz)]} onValueChange={([v]) => changeHz(toHz(v ?? 0))} />
        <div className="flex flex-wrap justify-center gap-2">
          {PRESETS.map((p) => (
            <button key={p} onClick={() => changeHz(p)} className="min-h-10 rounded-full border border-border px-4 text-sm text-muted-foreground active:bg-secondary">
              {p >= 1000 ? `${p / 1000}k` : p}
            </button>
          ))}
        </div>
        <Segmented
          label="Waveform"
          value={wave}
          options={WAVES}
          onChange={(w) => {
            setWave(w);
            player.current.setWaveform(w);
          }}
          format={(w) => w.slice(0, 3)}
        />
        <PrimaryButton onClick={toggle} className="w-full" variant={playing ? "danger" : "primary"}>
          {playing ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {playing ? "Stop" : "Play tone"}
        </PrimaryButton>
      </Panel>
      <div className="mt-4">
        <Notice>High frequencies may be inaudible but still loud. Keep the volume moderate.</Notice>
      </div>
    </Screen>
  );
}
