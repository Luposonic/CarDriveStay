"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export function SelectRateButton(props: {
  hotelId: string; hotelName: string; offerId: string; checkin: string; checkout: string; occupancies: { adults: number }[];
  shown: { total: { amount: number; currency: string }; roomName: string; boardName?: string; cancellation: string };
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  async function select() {
    setBusy(true);
    setError(undefined);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(props),
    });
    const body = await res.json();
    if (!res.ok) {
      setError(body.error ?? "Could not start booking");
      setBusy(false);
      return;
    }
    router.push(`/booking/${body.id}`);
  }

  return (
    <div>
      <button onClick={select} disabled={busy}
        className="rounded-full bg-stone-900 px-5 py-2 text-sm text-white transition hover:bg-stone-700 disabled:opacity-50">
        {busy ? "Checking…" : "Select"}
      </button>
      {error && <p className="mt-1 text-xs text-red-700">{error}</p>}
    </div>
  );
}
