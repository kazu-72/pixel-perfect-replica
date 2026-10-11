import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn("pt-safe px-5 pb-28", className)}>{children}</main>;
}

export function ScreenHeader({ title, subtitle, back }: { title: string; subtitle?: string; back?: boolean }) {
  return (
    <header className="mb-6">
      {back && (
        <Link to="/tools" className="-ml-2 mb-2 inline-flex min-h-11 items-center gap-1 px-2 text-sm text-muted-foreground">
          <ChevronLeft className="h-4 w-4" /> Tools
        </Link>
      )}
      <h1 className="text-3xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
    </header>
  );
}

export function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <section className={cn("rounded-3xl border border-border bg-card p-5", className)}>{children}</section>;
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "error" }) {
  return (
    <div
      role={tone === "error" ? "alert" : "note"}
      className={cn(
        "flex gap-3 rounded-2xl border p-4 text-sm",
        tone === "error"
          ? "border-destructive/40 bg-destructive/10 text-foreground"
          : "border-warning/30 bg-warning/10 text-foreground",
      )}
    >
      <AlertTriangle className={cn("mt-0.5 h-4 w-4 shrink-0", tone === "error" ? "text-destructive" : "text-warning")} />
      <div>{children}</div>
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  disabled,
  format = (v) => String(v),
}: {
  value: T;
  options: readonly T[];
  onChange: (v: T) => void;
  label: string;
  disabled?: boolean;
  format?: (v: T) => string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-flow-col gap-1 rounded-2xl bg-muted p-1">
      {options.map((o) => (
        <button
          key={String(o)}
          role="radio"
          aria-checked={o === value}
          disabled={disabled}
          onClick={() => onChange(o)}
          className={cn(
            "min-h-11 rounded-xl text-sm font-semibold transition-all disabled:opacity-50",
            o === value ? "bg-primary text-primary-foreground shadow-glow" : "text-muted-foreground",
          )}
        >
          {format(o)}
        </button>
      ))}
    </div>
  );
}

export function PrimaryButton({
  children,
  onClick,
  variant = "primary",
  disabled,
  className,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold transition-all active:scale-[0.98] disabled:opacity-40",
        variant === "primary" && "bg-primary text-primary-foreground shadow-glow",
        variant === "ghost" && "border border-border bg-secondary text-secondary-foreground",
        variant === "danger" && "border border-destructive/40 bg-destructive/15 text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}
