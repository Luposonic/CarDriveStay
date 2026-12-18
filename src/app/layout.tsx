import type { Metadata } from "next";
import Link from "next/link";
import { Spark } from "@/components/Chat";
import "./globals.css";

export const metadata: Metadata = {
  title: "Car Drive Stay",
  description: "Hotel booking for car clubs and enthusiast drivers: hand-picked stays with secure parking and great roads nearby.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <header className="sticky top-0 z-20 h-14 border-b border-stone-200 bg-[#fbfaf7]/90 backdrop-blur">
          <div className="flex h-full items-center justify-between px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-stone-900 text-white">
                <Spark className="h-3.5 w-3.5" />
              </span>
              <span className="whitespace-nowrap font-serif text-lg tracking-tight">Car Drive Stay</span>
            </Link>
            <div className="flex items-center gap-3">
            <Link href="/plan" className="rounded-full bg-stone-900 px-3 py-1 text-xs text-white hover:bg-stone-700">Plan a tour</Link>
            <span className="hidden rounded-full border border-stone-200 bg-white px-3 py-1 text-[11px] text-stone-500 sm:inline">
              Proof of concept<span className="hidden sm:inline"> · live rates from LiteAPI (Nuitee)</span>
            </span>
            </div>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
