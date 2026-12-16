import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Car Drive Stay",
  description: "Find somewhere worth driving to.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-GB" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <header className="border-b border-stone-200">
          <div className="mx-auto max-w-6xl px-6 py-5 flex items-baseline justify-between">
            <Link href="/" className="font-serif text-xl tracking-tight">
              Car Drive Stay
            </Link>
            <span className="text-xs uppercase tracking-[0.2em] text-stone-500">Proof of concept</span>
          </div>
        </header>
        <main className="flex-1">{children}</main>
        <footer className="border-t border-stone-200 text-xs text-stone-500">
          <div className="mx-auto max-w-6xl px-6 py-6">
            Hotel content, availability and rates supplied live by LiteAPI (Nuitee).
          </div>
        </footer>
      </body>
    </html>
  );
}
