import type { Metadata } from "next";
import Link from "next/link";
import { Alata, Playfair, Spline_Sans_Mono } from "next/font/google";
import { Logo } from "@/components/Logo";
import { TourNavLink } from "@/components/tour/TourLinks";
import { STRAPLINE } from "@/lib/site";
import "./globals.css";

const playfair = Playfair({ subsets: ["latin"], variable: "--font-playfair" });
const alata = Alata({ subsets: ["latin"], weight: "400", variable: "--font-alata" });
const splineMono = Spline_Sans_Mono({ subsets: ["latin"], variable: "--font-spline-mono" });

export const metadata: Metadata = {
  title: "Car Drive Stay",
  description: `${STRAPLINE}: stays with parking spelled out and great roads nearby.`,
};

const NAV = [
  { href: "/hotels", label: "Hotels" },
  { href: "/about#car-clubs", label: "Car clubs" },
  { href: "/about", label: "About" },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className={`h-full antialiased ${playfair.variable} ${alata.variable} ${splineMono.variable}`}>
      <body className="flex min-h-full flex-col">
        {/* 4rem tall: AppShell in Chat.tsx subtracts this height. */}
        <header className="sticky top-0 z-20 h-16 border-b border-line bg-cream">
          <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-2 px-4 sm:gap-4 sm:px-5 lg:px-9">
            <Link href="/" aria-label="Car Drive Stay home"><Logo /></Link>
            <nav aria-label="Main" className="flex items-center gap-3 text-[15px] md:gap-8">
              {NAV.map((n) => (
                <Link key={n.href} href={n.href} className="hidden hover:text-oxblood md:inline">{n.label}</Link>
              ))}
              <TourNavLink />
              <Link href="/search" className="whitespace-nowrap rounded bg-ink px-4 py-2 text-sm text-white transition hover:bg-oxblood">Plan a tour</Link>
            </nav>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
