import { createFileRoute } from "@tanstack/react-router";
import { Panel, Screen, ScreenHeader, Segmented } from "@/components/cw/ui";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { useSettings } from "@/lib/store";

export const Route = createFileRoute("/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Clearwater" },
      { name: "description", content: "Adjust tone volume, default duration and history." },
      { property: "og:title", content: "Settings — Clearwater" },
      { property: "og:description", content: "Adjust Clearwater preferences." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const [s, update] = useSettings();
  return (
    <Screen>
      <ScreenHeader title="Settings" />
      <div className="space-y-4">
        <Panel className="space-y-4">
          <div className="flex justify-between text-sm">
            <span className="font-semibold">Tone level</span>
            <span className="tabular-nums text-muted-foreground">{Math.round(s.volume * 100)}%</span>
          </div>
          <Slider aria-label="Tone level" min={5} max={100} step={5} value={[s.volume * 100]} onValueChange={([v]) => update({ volume: (v ?? 50) / 100 })} />
          <p className="text-xs text-muted-foreground">Sets the in-app level. Your device volume buttons still control the final loudness.</p>
        </Panel>
        <Panel className="space-y-3">
          <div className="text-sm font-semibold">Default Water Eject duration</div>
          <Segmented label="Default duration" value={s.defaultDuration} options={[15, 30, 60] as const} onChange={(v) => update({ defaultDuration: v })} format={(v) => `${v}s`} />
        </Panel>
        <Panel className="flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold">Keep session history</div>
            <div className="text-xs text-muted-foreground">Stored only on this device</div>
          </div>
          <Switch checked={s.keepHistory} onCheckedChange={(v) => update({ keepHistory: v })} aria-label="Keep session history" />
        </Panel>
        <p className="pt-2 text-center text-xs text-muted-foreground">Clearwater v0.1 · Plays sound only; it can't diagnose or repair hardware.</p>
      </div>
    </Screen>
  );
}
