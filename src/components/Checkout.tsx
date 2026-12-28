"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { PublicBooking } from "@/server/http";
import { money } from "@/lib/format";
import { AppShell, AssistantMessage, Thinking, UserBubble, dateRange } from "@/components/Chat";
import { TourStep } from "@/components/tour/TourLinks";
import { BookingSummary } from "@/components/BookingSummary";

declare global {
  interface Window {
    LiteAPIPayment?: new (config: Record<string, unknown>) => { handlePayment: () => void };
  }
}

/** Lead guest, kept for this browser session so a tour's second and third hotels don't ask again. */
const GUEST = "cds-lead-guest";
type Lead = { firstName: string; lastName: string; email: string };
function savedLead(): Partial<Lead> {
  try { return JSON.parse(sessionStorage.getItem(GUEST) ?? "{}") ?? {}; } catch { return {}; }
}

const SDK_URL = "https://payment-wrapper.liteapi.travel/dist/liteAPIPayment.js?v=a1";

type Step =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "details"; booking: PublicBooking; priceChanged: boolean; lead: Partial<Lead> }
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

export function Checkout({ id, photo }: { id: string; photo?: string }) {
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
      setStep({ kind: "details", booking: body.booking, priceChanged: body.priceChanged, lead: savedLead() });
    })().catch(() => setStep({ kind: "error", message: "Something went wrong. Please try again." }));
  }, [id, router]);

  async function submitDetails(form: FormData) {
    if (step.kind !== "details") return;
    const holder = { firstName: form.get("firstName"), lastName: form.get("lastName"), email: form.get("email") };
    try { sessionStorage.setItem(GUEST, JSON.stringify(holder)); } catch {}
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

  const b = "booking" in step ? step.booking : undefined;
  const price = b ? b.prebookPrice ?? b.quotedPrice : undefined;
  const tile = "rounded bg-sand px-4 py-2.5 ring-1 ring-transparent transition focus-within:bg-white focus-within:ring-ink";
  const label = "block font-mono text-[11px] uppercase tracking-[0.05em] text-ink/70";
  const input = "mt-0.5 block w-full bg-transparent text-[15px] text-ink outline-none";

  const conversation = (
    <>
      <TourStep bookingId={id} />
      <UserBubble>
        {b ? `Book ${b.roomName ?? "this room"} at ${b.hotelName ?? "this hotel"}, ${dateRange(b.checkin, b.checkout)}.` : "Book this room."}
      </UserBubble>
      {step.kind === "loading" && <Thinking label="Holding your rate with the hotel…" />}
      {step.kind === "error" && (
        <AssistantMessage>
          <p>{step.message}</p>
          <Link className="text-sm underline underline-offset-2" href="/tour">Back to your tour</Link>
        </AssistantMessage>
      )}
      {step.kind === "resume" && (
        <AssistantMessage>
          <p>This booking is already {step.booking.state.replace(/_/g, " ")}.</p>
          <a className="text-sm underline underline-offset-2" href={`/booking/${id}/return`}>Check booking status</a>
        </AssistantMessage>
      )}
      {step.kind === "details" && b && price && (
        <AssistantMessage meta="Sandbox test mode · no real card is charged">
          <p>I&apos;ve held this rate with the hotel at <strong className="font-medium">{money(price)}</strong>.</p>
          {step.priceChanged && (
            <p className="rounded bg-sand px-3 py-2 text-sm text-oxblood">
              The price changed from {money(b.quotedPrice)} to {money(price)} when I held the room. Only continue if that&apos;s fine.
            </p>
          )}
          <p>Who&apos;s the lead guest?</p>
        </AssistantMessage>
      )}
      {step.kind === "payment" && (
        <AssistantMessage meta="Sandbox test mode · no real card is charged">
          <p>Thanks. Pay on the right to confirm. Card details go straight to Nuitee&apos;s payment form, so Car Drive Stay never sees them.</p>
          <p className="text-sm text-ink/70">Test card: 4242 4242 4242 4242, any future expiry, any 3-digit CVC.</p>
        </AssistantMessage>
      )}
    </>
  );

  const composer = b && price ? (
    <BookingSummary hotelName={b.hotelName} photo={photo} checkin={b.checkin} checkout={b.checkout} occupancies={b.occupancies}
      roomName={b.roomName} boardName={b.boardName} cancellation={b.quotedCancellation} total={price} />
  ) : null;

  const canvas = (
    <div className="mx-auto max-w-xl pt-2 lg:pt-10">
      {step.kind === "details" ? (
        <form action={submitDetails} className="rounded border border-line bg-white p-6">
          <h1 className="font-serif text-3xl tracking-tight">Lead guest</h1>
          <p className="mt-1 text-sm text-ink/70">The name the hotel will check you in under.</p>
          <div className="mt-6 grid grid-cols-2 gap-2">
            <div className={tile}><label className={label} htmlFor="firstName">First name</label><input id="firstName" name="firstName" required defaultValue={step.lead.firstName} autoComplete="given-name" className={input} /></div>
            <div className={tile}><label className={label} htmlFor="lastName">Last name</label><input id="lastName" name="lastName" required defaultValue={step.lead.lastName} autoComplete="family-name" className={input} /></div>
            <div className={`${tile} col-span-2`}><label className={label} htmlFor="email">Email</label><input id="email" name="email" type="email" required defaultValue={step.lead.email} autoComplete="email" className={input} /></div>
          </div>
          <button className="mt-5 w-full rounded bg-ink px-5 py-3 text-white transition hover:bg-oxblood">Continue to payment</button>
        </form>
      ) : step.kind === "payment" ? (
        <div className="rounded border border-line bg-white p-6">
          <h1 className="font-serif text-3xl tracking-tight">Payment</h1>
          <p className="mt-1 text-sm text-ink/70">Secure card form from Nuitee.</p>
          <div id="payment-element" className="mt-6" />
        </div>
      ) : step.kind === "loading" ? (
        <div className="h-72 animate-pulse rounded bg-sand" />
      ) : null}
    </div>
  );

  return <AppShell conversation={conversation} composer={composer} canvas={canvas} />;
}
