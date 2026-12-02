export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg viewBox="0 0 64 64" className="h-8 w-8 shrink-0" aria-hidden="true">
        <path d="M32 6 12 14v16c0 13 8.5 22.5 20 28 11.5-5.5 20-15 20-28V14L32 6z" fill="none" className="stroke-navy" strokeWidth="5" strokeLinejoin="round" />
        <path d="m22 32 7 7 14-14" fill="none" className="stroke-brand" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-xl font-bold tracking-tight text-navy">
        TrackBefore<span className="text-brand">Hack</span>
      </span>
    </span>
  );
}
