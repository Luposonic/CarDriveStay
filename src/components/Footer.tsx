import Link from "next/link";
import { Logo } from "@/components/Logo";
import { REGIONS } from "@/domain/regions";
import { LITEAPI_URL, STRAPLINE } from "@/lib/site";

const COMPANY = [
  { href: "/about", label: "About us" },
  { href: "/about#how-we-choose", label: "How we choose hotels" },
  { href: "/about#car-clubs", label: "Car clubs" },
  { href: "/plan", label: "Plan a tour" },
];

export function Footer() {
  return (
    <footer className="-mt-px border-t border-line bg-cream">
      <div className="mx-auto max-w-[1440px] px-5 lg:px-9">
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-16">
          <div className="sm:col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-4 max-w-xs text-ink/80">{STRAPLINE}.</p>
          </div>
          <Column title="Hotels" links={[
            { href: "/hotels", label: "All hotels" },
            ...REGIONS.map((r) => ({ href: `/hotels#${r.slug}`, label: r.name })),
          ]} />
          <Column title="Car Drive Stay" links={COMPANY} />
        </div>
        <div className="eyebrow flex flex-col gap-2 border-t border-line py-6 text-ink/70 sm:flex-row sm:justify-between">
          <p>Car Drive Stay</p>
          <p>Powered by <a href={LITEAPI_URL} className="text-oxblood underline-offset-4 hover:underline">LiteAPI by Nuitee</a></p>
        </div>
      </div>
    </footer>
  );
}

function Column({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  return (
    <nav aria-label={title}>
      <p className="eyebrow text-oxblood">{title}</p>
      <ul className="mt-4 space-y-2.5">
        {links.map((l) => <li key={l.label}><Link href={l.href} className="text-ink/80 hover:text-oxblood">{l.label}</Link></li>)}
      </ul>
    </nav>
  );
}
