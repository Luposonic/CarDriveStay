/** The round up-arrow submit button used in every chat and search box. */
export function SendButton({ label, disabled, className = "" }: { label: string; disabled?: boolean; className?: string }) {
  return (
    <button type="submit" disabled={disabled} aria-label={label}
      className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-ink text-white transition hover:bg-oxblood disabled:cursor-not-allowed disabled:opacity-30 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
