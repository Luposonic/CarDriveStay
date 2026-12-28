/** A map pin whose head is a three-spoke steering wheel. Takes its colour from the text colour. Same drawing as src/app/icon.svg. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 60" className={className} fill="currentColor" aria-hidden>
      <path fillRule="evenodd" d="M24 59C24 59 46 39.5 46 23A22 22 0 1 0 2 23C2 39.5 24 59 24 59ZM24 7.5A15.5 15.5 0 1 1 24 38.5A15.5 15.5 0 1 1 24 7.5Z" />
      <path d="M8 20.6 L40 20.6 L40 24 L28.6 25.6 A5 5 0 0 1 25.8 27.6 L25.4 40 L22.6 40 L22.2 27.6 A5 5 0 0 1 19.4 25.6 L8 24Z" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-3">
      <LogoMark className="h-9 w-auto text-oxblood" />
      <span className="whitespace-nowrap font-serif text-[22px] tracking-tight text-ink">Car Drive Stay</span>
    </span>
  );
}
