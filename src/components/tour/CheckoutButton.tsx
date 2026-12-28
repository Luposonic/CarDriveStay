"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { startCheckout, type CheckoutResult } from "./checkout";

export function CheckoutButton({ children, disabled, onStop, quiet, className = "" }: {
  children: React.ReactNode; disabled?: boolean; onStop: (r: Extract<CheckoutResult, { kind: "stop" }> | undefined) => void; className?: string;
  /** Smaller outlined style, for a reply in the conversation. */
  quiet?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function go() {
    setBusy(true);
    onStop(undefined);
    try {
      const r = await startCheckout();
      if (r.kind === "go") router.push(r.href);
      else onStop(r);
    } catch (e) {
      onStop({ kind: "stop", gone: [], message: e instanceof Error ? e.message : "Something went wrong. Please try again." });
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" onClick={go} disabled={busy || disabled}
      className={`cursor-pointer rounded transition ${quiet ? "border border-line bg-white px-4 py-2 text-sm hover:border-ink" : "bg-ink px-5 py-3 text-white hover:bg-oxblood"} disabled:cursor-not-allowed disabled:opacity-50 ${className}`}>
      {busy ? "Checking with the hotels…" : children}
    </button>
  );
}
