import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Notice, Panel, PrimaryButton, Screen, ScreenHeader } from "@/components/cw/ui";
import { TonePlayer } from "@/lib/audio/tone";
import { onAudioInterrupted } from "@/lib/audio/context";
import { logSession, useSettings } from "@/lib/store";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tools/speaker-test")({
  head: () => ({
    meta: [
      { title: "Speaker Test — Clearwater" },
      { name: "description", content: "Play a test tone on the left, right or both speaker channels." },
      { property: "og:title", content: "Speaker Test — Clearwater" },
      { property: "og:description", content: "Play a test tone on the left, right or both speaker channels." },
    ],
  }),
  component: SpeakerTest,
});

const CHANNELS = [
  { id: "left", label: "Left", pan: -1 },
  { id: "both", label: "Both", pan: 0 },
  { id: "right", label: "Right", pan: 1 },
] as const;

function SpeakerTest() {
  const [settings] = useSettings();
  const [active, setActive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const player = useRef(new TonePlayer());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const p = player.current;
    const off = onAudioInterrupted(() => {
      if (!p.playing) return;
      clearTimeout(timer.current);
      p.stop();
      setActive(null);
    });
    return () => {
      off();
      clearTimeout(timer.current);
      p.stop();
    };
  }, []);

  const play = async (c: (typeof CHANNELS)[number]) => {
    clearTimeout(timer.current);
    if (active === c.id) {
      player.current.stop();
      setActive(null);
      return;
    }
    setError(null);
    try {
      await player.current.start({ frequency: 440, volume: settings.volume, pan: c.pan });
      setActive(c.id);
      logSession({ tool: "Speaker Test", seconds: 2, outcome: "completed", detail: `${c.label} channel` });
      timer.current = setTimeout(() => {
        player.current.stop();
        setActive(null);
      }, 2000);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  return (
    <Screen>
      <ScreenHeader back title="Speaker Test" subtitle="Plays a 440 Hz tone for 2 seconds" />
      {error && <Notice tone="error">{error}</Notice>}
      <Panel className="mt-3">
        <div className="grid grid-cols-3 gap-3">
          {CHANNELS.map((c) => (
            <PrimaryButton
              key={c.id}
              variant={active === c.id ? "primary" : "ghost"}
              onClick={() => play(c)}
              className={cn("min-h-24 flex-col", active === c.id && "animate-pulse")}
            >
              {c.label}
            </PrimaryButton>
          ))}
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Listen for which side the sound comes from. Many iPhones have one bottom speaker and use the earpiece as the second channel, so
          left/right may sound similar. Headphones give the clearest result.
        </p>
      </Panel>
    </Screen>
  );
}
