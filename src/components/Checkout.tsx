"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { PublicBooking } from "@/server/http";
import { money } from "@/lib/format";

declare global {
  interface Window {
    LiteAPIPayment?: new (config: Record<string, unknown>) => { handlePayment: () => void };
  }
}

const SDK_URL = "https://payment-wrapper.liteapi.travel/dist/liteAPIPayment.js?v=a1";

type Step =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "details"; booking: PublicBooking; priceChanged: boolean }
  | { kind: "payment"; booking: PublicBooking }
  | { kind: "resume"; booking: PublicBooking };

function loadSdk(): Promise<void> {
  if (window.LiteAPIPayment) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SDK_URL;
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("Could not load the payment form"));
    document.body.appendChild(s);
  });
}

export function Checkout({ id }: { id: string }) {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "loading" });
  const secret = useRef<{ key: string; env: string }>(null);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return; // StrictMode runs effects twice; prebook must run once
    started.current = true;
    (async () => {
      const current = await fetch(`/api/bookings/${id}`).then((r) => r.json());
      if (current.state && !["availability_checked", "prebooked", "payment_failed"].includes(current.state)) {
        if (current.state === "confirmed") router.replace(`/confirmation/${id}`);
        else setStep({ kind: "resume", booking: current });
        return;
      }
      const res = await fetch(`/api/bookings/${id}/prebook`, { method: "POST" });
      const body = await res.json();
      if (!res.ok) return setStep({ kind: "error", message: body.error });
      secret.current = { key: body.secretKey, env: body.paymentEnvironment };
      setStep({ kind: "details", booking: body.booking, priceChanged: body.priceChanged });
    })().catch(() => setStep({ kind: "error", message: "Something went wrong. Please try again." }));
  }, [id, router]);

  async function submitDetails(form: FormData) {
    if (step.kind !== "details") return;
    const holder = { firstName: form.get("firstName"), lastName: form.get("lastName"), email: form.get("email") };
    const res = await fetch(`/api/bookings/${id}/pay`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ holder, guests: step.booking.occupancies.map((_, i) => ({ occupancyNumber: i + 1, ...holder })) }),
    });
    const body = await res.json();
    if (!res.ok) return setStep({ kind: "error", message: body.error });
    setStep({ kind: "payment", booking: body });
  }

  useEffect(() => {
    if (step.kind !== "payment" || !secret.current) return;
    const { key, env } = secret.current;
    loadSdk()
      .then(() => {
        const Payment = window.LiteAPIPayment!;
        new Payment({
          publicKey: env, // "sandbox" only: the server refuses to prebook with a live key
          secretKey: key,
          returnUrl: `${location.origin}/booking/${id}/return`,
          targetElement: "#payment-element",
          appearance: { theme: "flat" },
          options: { business: { name: "Car Drive Stay" } },
        }).handlePayment();
      })
      .catch((e: Error) => setStep({ kind: "error", message: e.message }));
  }, [step.kind, id]);

  if (step.kind === "loading") return <p className="text-sm text-stone-500">Holding your rate with the hotel…</p>;
  if (step.kind === "error")
    return (
      <div className="border border-red-200 bg-red-50 p-5 text-sm text-red-800">
        <p>{step.message}</p>
        <button className="mt-3 underline" onClick={() => history.back()}>Back to rooms</button>
      </div>
    );
  if (step.kind === "resume")
    return (
      <div className="border border-stone-200 bg-white p-5 text-sm">
        <p>This booking is {step.booking.state.replace(/_/g, " ")}.</p>
        <a className="mt-3 inline-block underline" href={`/booking/${id}/return`}>Check booking status</a>
      </div>
    );

  const b = step.booking;
  const price = b.prebookPrice ?? b.quotedPrice;
  return (
    <div>
      <p className="mb-4 border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
        Sandbox test mode. No real card is charged. Use test card 4242 4242 4242 4242, any future expiry, any 3-digit CVC.
      </p>
      <h1 className="font-serif text-3xl">{b.hotelName}</h1>
      <p className="mt-1 text-sm text-stone-500">
        {b.checkin} to {b.checkout} · {b.roomName}{b.boardName ? ` · ${b.boardName}` : ""}
      </p>
      <p className="mt-1 text-sm text-stone-500">{b.quotedCancellation}</p>
      <p className="mt-4 text-2xl">{money(price)}</p>
      {step.kind === "details" && step.priceChanged && (
        <p className="mt-2 text-sm text-amber-800">
          The hotel&apos;s price changed from {money(b.quotedPrice)} to {money(price)} when we held the room. Continue only if you accept the new price.
        </p>
      )}

      {step.kind === "details" ? (
        <form action={submitDetails} className="mt-8 grid gap-3">
          <h2 className="font-serif text-xl">Lead guest</h2>
          <input name="firstName" required placeholder="First name" className="border border-stone-300 p-2" />
          <input name="lastName" required placeholder="Last name" className="border border-stone-300 p-2" />
          <input name="email" type="email" required placeholder="Email" className="border border-stone-300 p-2" />
          <button className="mt-2 bg-stone-900 px-4 py-3 text-white">Continue to payment</button>
        </form>
      ) : (
        <div className="mt-8">
          <h2 className="font-serif text-xl">Payment</h2>
          <p className="mt-1 text-xs text-stone-500">Card details go straight to Nuitee&apos;s payment form. Car Drive Stay never sees them.</p>
          <div id="payment-element" className="mt-4" />
        </div>
      )}
    </div>
  );
}
