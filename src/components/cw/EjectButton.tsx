import { cn } from "@/lib/utils";
import type { CountdownState } from "@/hooks/use-countdown";

interface Props {
  state: CountdownState;
  remainingMs: number;
  totalMs: number;
  onPress: () => void;
}

export function EjectButton({ state, remainingMs, totalMs, onPress }: Props) {
  const active = state === "running";
  const progress = state === "idle" ? 0 : 1 - remainingMs / totalMs;
  const R = 112;
  const C = 2 * Math.PI * R;
  const label =
    state === "running" ? "Pause" : state === "paused" ? "Resume" : state === "done" ? "Run again" : "Water Eject";

  return (
    <div className="relative mx-auto grid h-64 w-64 place-items-center">
      {active &&
        [0, 0.8, 1.6].map((d) => (
          <span
            key={d}
            className="absolute inset-6 animate-ripple rounded-full border-2 border-primary/50"
            style={{ animationDelay: `${d}s` }}
          />
        ))}
      <svg viewBox="0 0 240 240" className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="120" cy="120" r={R} fill="none" stroke="var(--muted)" strokeWidth="6" />
        <circle
          cx="120"
          cy="120"
          r={R}
          fill="none"
          stroke="var(--primary)"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={C * (1 - progress)}
          className="transition-[stroke-dashoffset] duration-100"
        />
      </svg>
      <button
        onClick={onPress}
        aria-label={label}
        className={cn(
          "relative grid h-48 w-48 place-items-center rounded-full bg-water text-primary-foreground shadow-glow transition-transform active:scale-95",
          state === "idle" && "animate-float",
        )}
      >
        <span className="text-center">
          <span className="block font-display text-5xl font-semibold tabular-nums">
            {Math.ceil(remainingMs / 1000)}
            <span className="text-xl">s</span>
          </span>
          <span className="mt-1 block text-sm font-semibold uppercase tracking-widest">{label}</span>
        </span>
      </button>
    </div>
  );
}
