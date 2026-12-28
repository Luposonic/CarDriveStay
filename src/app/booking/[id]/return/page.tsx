import { Suspense } from "react";
import { BookingStatus } from "@/components/BookingStatus";

export default function ReturnPage({ params }: PageProps<"/booking/[id]/return">) {
  return (
    <div className="px-6 py-10">
      <Suspense fallback={<p className="text-sm text-ink/70">Loading…</p>}>
        {params.then(({ id }) => <BookingStatus id={id} />)}
      </Suspense>
    </div>
  );
}
