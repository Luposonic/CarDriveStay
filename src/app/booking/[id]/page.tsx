import { Suspense } from "react";
import type { Metadata } from "next";
import { Checkout } from "@/components/Checkout";

export const metadata: Metadata = { title: "Book · Car Drive Stay" };

export default function BookingPage({ params }: PageProps<"/booking/[id]">) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <Suspense fallback={<p className="text-sm text-stone-500">Loading…</p>}>
        {params.then(({ id }) => <Checkout id={id} />)}
      </Suspense>
    </div>
  );
}
