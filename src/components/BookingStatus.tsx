"use client";
import { useEffect, useRef, useState } from "react";
import type { PublicBooking } from "@/server/http";

/** Landing page after the payment SDK. Finalises once, then polls until a terminal state. */
export function BookingStatus({ id }: { id: string }) {
  const [b, setB] = useState<PublicBooking>();
  const [error, setError] = useState<string>();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    let cancelled = false;
    (async () => {
      // Stripe appends payment_intent, its client secret and redirect_status. Read status, then drop them from the URL.
      const redirectStatus = new URLSearchParams(location.search).get("redirect_status");
      history.replaceState(null, "", location.pathname);
      const res = await fetch(`/api/bookings/${id}/finalise`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ redirectStatus }),
      });
      let body = await res.json();
      if (!res.ok) { setError(body.error); return; }
      for (let i = 0; i < 20 && !cancelled; i++) {
        setB(body);
        if (body.state === "confirmed") { location.replace(`/confirmation/${id}`); return; }
        if (body.state !== "booking_pending") return;
        await new Promise((r) => setTimeout(r, 3000 + i * 1000));
        body = await fetch(`/api/bookings/${id}`).then((r) => r.json());
      }
    })().catch(() => setError("We couldn't check your booking. Refresh to try again."));
    return () => { cancelled = true; };
  }, [id]);

  if (error) return <p className="text-sm text-red-700">{error}</p>;
  if (!b || b.state === "booking_pending" || b.state === "payment_pending")
    return (
      <div>
        <h1 className="font-serif text-2xl">Confirming with the hotel…</h1>
        <p className="mt-2 text-sm text-stone-500">Payment is not the same as a confirmed room. We&apos;re waiting for the hotel&apos;s confirmation. Please don&apos;t pay again.</p>
      </div>
    );
  if (b.state === "payment_failed")
    return (
      <div>
        <h1 className="font-serif text-2xl">Payment not completed</h1>
        <p className="mt-2 text-sm text-stone-600">No booking was made. <a className="underline" href={`/booking/${id}`}>Try again</a> (we&apos;ll re-hold the rate first).</p>
      </div>
    );
  return (
    <div>
      <h1 className="font-serif text-2xl">Booking not completed</h1>
      <p className="mt-2 text-sm text-stone-600">{b.error ?? `Status: ${b.state.replace(/_/g, " ")}`}</p>
    </div>
  );
}
