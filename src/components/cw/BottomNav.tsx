import { Link } from "@tanstack/react-router";
import { Droplet, Wrench, History, Settings } from "lucide-react";

const items = [
  { to: "/", label: "Home", icon: Droplet, exact: true },
  { to: "/tools", label: "Tools", icon: Wrench, exact: false },
  { to: "/history", label: "History", icon: History, exact: true },
  { to: "/settings", label: "Settings", icon: Settings, exact: true },
] as const;

export function BottomNav() {
  return (
    <nav
      aria-label="Main"
      className="pb-safe fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] border-t border-border bg-background/85 backdrop-blur-xl"
    >
      <ul className="grid grid-cols-4">
        {items.map(({ to, label, icon: Icon, exact }) => (
          <li key={to}>
            <Link
              to={to}
              activeOptions={{ exact }}
              className="flex min-h-14 flex-col items-center justify-center gap-1 pt-2 text-[11px] font-medium text-muted-foreground transition-colors data-[status=active]:text-primary"
            >
              <Icon className="h-5 w-5" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
