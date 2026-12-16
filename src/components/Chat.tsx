/** Conversation primitives for the AI-style app shell. Server-safe: no hooks. */

export function Spark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 2l1.8 6.2L20 10l-6.2 1.8L12 18l-1.8-6.2L4 10l6.2-1.8z" />
    </svg>
  );
}

/**
 * One third conversation and composer, two thirds canvas. On desktop each side scrolls on its own
 * and the composer stays pinned, like a chat app. On mobile they stack.
 */
export function AppShell({ conversation, composer, canvas }: {
  conversation: React.ReactNode; composer: React.ReactNode; canvas: React.ReactNode;
}) {
  return (
    <div className="lg:grid lg:h-[calc(100svh-3.5rem)] lg:grid-cols-[minmax(360px,1fr)_minmax(0,2fr)]">
      <aside className="flex flex-col border-stone-200 bg-[#f4f2ec] lg:min-h-0 lg:border-r">
        <div className="flex-1 space-y-5 px-5 py-6 lg:overflow-y-auto lg:px-6">{conversation}</div>
        <div className="px-4 pb-4 lg:px-5 lg:pb-5">{composer}</div>
      </aside>
      <section className="min-w-0 px-5 py-6 lg:overflow-y-auto lg:px-8 lg:py-8">{canvas}</section>
    </div>
  );
}

export function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-3xl rounded-br-lg bg-stone-900 px-4 py-2.5 text-[15px] leading-snug text-white">{children}</div>
    </div>
  );
}

export function AssistantMessage({ children, meta }: { children: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-stone-900 ring-1 ring-stone-200">
        <Spark className="h-3.5 w-3.5" />
      </span>
      <div className="min-w-0 flex-1 space-y-2 text-[15px] leading-relaxed text-stone-800">
        {children}
        {meta && <p className="text-[11px] text-stone-500">{meta}</p>}
      </div>
    </div>
  );
}

export function Thinking({ label }: { label: string }) {
  return (
    <AssistantMessage>
      <p className="flex items-center gap-2 text-stone-500">
        <span className="flex gap-1" aria-hidden>
          {[0, 150, 300].map((d) => (
            <span key={d} className="h-1.5 w-1.5 animate-pulse rounded-full bg-stone-400" style={{ animationDelay: `${d}ms` }} />
          ))}
        </span>
        {label}
      </p>
    </AssistantMessage>
  );
}

export function CardSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-3xl border border-stone-200 bg-white">
          <div className="aspect-[3/2] animate-pulse bg-stone-100" />
          <div className="space-y-2 p-5">
            <div className="h-5 w-2/3 animate-pulse rounded bg-stone-100" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-stone-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

/** "15–17 Jan 2027" style range, en dash per house style. */
export function dateRange(checkin: string, checkout: string) {
  const f = (s: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", ...o }).format(new Date(s + "T00:00:00Z"));
  const sameMonth = checkin.slice(0, 7) === checkout.slice(0, 7);
  return sameMonth
    ? `${f(checkin, { day: "numeric" })}–${f(checkout, { day: "numeric", month: "short", year: "numeric" })}`
    : `${f(checkin, { day: "numeric", month: "short" })} – ${f(checkout, { day: "numeric", month: "short", year: "numeric" })}`;
}
