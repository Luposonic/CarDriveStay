import { Suspense } from "react";
import type { Metadata } from "next";
import { Checkout } from "@/components/Checkout";
import { stayPhoto } from "@/server/stay-photo";
import { getBooking } from "@/server/booking-store";

export const metadata: Metadata = { title: "Book · Car Drive Stay" };

export default function BookingPage({ params }: PageProps<"/booking/[id]">) {
  return (
    <Suspense fallback={<p className="p-6 text-sm text-stone-500">Loading…</p>}>
      {params.then(async ({ id }) => {
        const b = await getBooking(id);
        return <Checkout id={id} photo={b ? await stayPhoto(b.hotelId) : undefined} />;
      })}
    </Suspense>
  );
}
