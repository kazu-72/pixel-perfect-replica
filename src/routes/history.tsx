import { createFileRoute } from "@tanstack/react-router";
import { Panel, PrimaryButton, Screen, ScreenHeader } from "@/components/cw/ui";
import { clearHistory, useHistory } from "@/lib/store";

export const Route = createFileRoute("/history")({
  head: () => ({
    meta: [
      { title: "History — Clearwater" },
      { name: "description", content: "Your recent Clearwater sessions, stored on this device." },
      { property: "og:title", content: "History — Clearwater" },
      { property: "og:description", content: "Your recent Clearwater sessions." },
    ],
  }),
  component: HistoryPage,
});

function HistoryPage() {
  const items = useHistory();
  return (
    <Screen>
      <ScreenHeader title="History" subtitle="Sessions you've run, saved on this device" />
      {items.length === 0 ? (
        <Panel className="text-center text-sm text-muted-foreground">No sessions yet. Run a tool and it will appear here.</Panel>
      ) : (
        <>
          <ul className="space-y-2">
            {items.map((h) => (
              <li key={h.id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4">
                <div className="min-w-0">
                  <div className="font-semibold">{h.tool}</div>
                  <div className="truncate text-xs text-muted-foreground">
                    {new Date(h.at).toLocaleString()} {h.detail && `· ${h.detail}`}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className="tabular-nums">{h.seconds}s</div>
                  <div className="text-xs capitalize text-muted-foreground">{h.outcome}</div>
                </div>
              </li>
            ))}
          </ul>
          <PrimaryButton variant="ghost" onClick={clearHistory} className="mt-6 w-full">
            Clear history
          </PrimaryButton>
        </>
      )}
    </Screen>
  );
}
