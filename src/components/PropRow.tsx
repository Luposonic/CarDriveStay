/** Full-width sand band of three numbered points. */
export function PropRow({ items, headingLevel: H = "h2" }: { items: { label: string; title: string; body: string }[]; headingLevel?: "h2" | "h3" }) {
  return (
    <section className="border-y border-line bg-sand">
      <ul className="mx-auto grid max-w-[1440px] gap-10 px-5 py-12 md:grid-cols-3 lg:gap-14 lg:px-9">
        {items.map((it, i) => (
          <li key={it.label}>
            <p className="eyebrow text-oxblood">0{i + 1} · {it.label}</p>
            <H className="mt-1.5 font-serif text-[26px] leading-tight tracking-tight">{it.title}</H>
            <p className="mt-2 max-w-md text-[15px] leading-relaxed text-ink/80">{it.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
