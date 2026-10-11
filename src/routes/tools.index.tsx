import { createFileRoute } from "@tanstack/react-router";
import { Speaker, AudioWaveform, Gauge } from "lucide-react";
import { Screen, ScreenHeader } from "@/components/cw/ui";
import { ToolCard } from "./index";

export const Route = createFileRoute("/tools/")({
  head: () => ({
    meta: [
      { title: "Tools — Clearwater" },
      { name: "description", content: "Speaker test, tone generator and sound meter." },
      { property: "og:title", content: "Tools — Clearwater" },
      { property: "og:description", content: "Speaker test, tone generator and sound meter." },
    ],
  }),
  component: Tools,
});

function Tools() {
  return (
    <Screen>
      <ScreenHeader title="Tools" subtitle="Simple audio utilities for your device" />
      <div className="space-y-3">
        <ToolCard to="/tools/speaker-test" icon={Speaker} title="Speaker Test" text="Check left, right and both channels" />
        <ToolCard to="/tools/tone" icon={AudioWaveform} title="Tone Generator" text="Play any frequency from 20 Hz to 20 kHz" />
        <ToolCard to="/tools/meter" icon={Gauge} title="Sound Meter" text="See live microphone input level" />
      </div>
    </Screen>
  );
}
