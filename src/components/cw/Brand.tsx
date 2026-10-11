export function DropLogo({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="cwdrop" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary-glow)" />
          <stop offset="1" stopColor="var(--accent)" />
        </linearGradient>
      </defs>
      <path d="M20 3C14 11 8 17.5 8 25a12 12 0 0 0 24 0C32 17.5 26 11 20 3Z" fill="url(#cwdrop)" />
      <path d="M14 26c1.5 3 4 4.5 7 4.5" stroke="var(--background)" strokeWidth="2.2" strokeLinecap="round" fill="none" opacity=".55" />
      <path d="M12.5 21.5c2.5-1.6 5-1.6 7.5 0s5 1.6 7.5 0" stroke="var(--background)" strokeWidth="1.6" strokeLinecap="round" fill="none" opacity=".3" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <div className="flex items-center gap-2.5">
      <DropLogo />
      <span className="font-display text-2xl font-semibold tracking-tight">
        Clear<span className="text-primary">water</span>
      </span>
    </div>
  );
}
