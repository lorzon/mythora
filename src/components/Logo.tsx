export function LogoMark({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lm-fruit" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c4b5fd" />
          <stop offset="0.5" stopColor="#8b5cf6" />
          <stop offset="1" stopColor="#2563eb" />
        </linearGradient>
        <linearGradient id="lm-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde9b0" />
          <stop offset="1" stopColor="#e0a92e" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="35" r="23" fill="url(#lm-fruit)" />
      <path d="M17 31c6-6 12-6 15 0s9 6 15 0" stroke="url(#lm-gold)" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M17 41c6-6 12-6 15 0s9 6 15 0" stroke="url(#lm-gold)" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity=".8" />
      <path d="M32 12c2-6 8-9 14-7-3 5-8 7-14 7z" fill="url(#lm-gold)" />
      <circle cx="32" cy="35" r="26.5" fill="none" stroke="url(#lm-gold)" strokeWidth="1.6" opacity=".7" />
    </svg>
  );
}

export function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark />
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-black tracking-[0.18em] text-white">MYTHORA</span>
          <span className="text-[9px] font-semibold tracking-[0.35em] text-gold-400/90">MARKETPLACE</span>
        </span>
      )}
    </span>
  );
}
