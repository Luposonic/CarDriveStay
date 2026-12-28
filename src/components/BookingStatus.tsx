"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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

  const card = (title: string, body: React.ReactNode, pending = false) => (
    <div className="mx-auto mt-10 max-w-md rounded border border-line bg-white p-7 text-center">
      {pending && (
        <span className="mx-auto mb-4 flex w-fit gap-1" aria-hidden>
          {[0, 150, 300].map((d) => <span key={d} className="h-2 w-2 animate-pulse rounded-full bg-ink/40" style={{ animationDelay: `${d}ms` }} />)}
        </span>
      )}
      <h1 className="font-serif text-2xl tracking-tight">{title}</h1>
      <div className="mt-2 text-sm text-ink/80">{body}</div>
    </div>
  );

  if (error) return card("Something went wrong", error);
  if (!b || b.state === "booking_pending" || b.state === "payment_pending")
    return card("Confirming with the hotel…", <>Payment isn&apos;t the same as a confirmed room, so I&apos;m waiting for the hotel to confirm. Please don&apos;t pay again.</>, true);
  if (b.state === "payment_failed")
    return card("Payment not completed", <>No booking was made. <a className="underline underline-offset-2" href={`/booking/${id}`}>Try again</a> and I&apos;ll hold the rate first.</>);
  return card("Booking not completed", <>{b.error ?? `Status: ${b.state.replace(/_/g, " ")}`} <Link className="underline underline-offset-2" href="/tour">Back to your tour</Link></>);
}
