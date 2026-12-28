"use client";
import { useRouter } from "next/navigation";
import { addStay, type TourStay } from "@/domain/basket";
import { updateTour } from "@/components/tour/store";

/** Choosing a room adds it to the visitor's tour, then shows the tour on the map. */
export function SelectRateButton({ stay }: { stay: TourStay }) {
  const router = useRouter();
  return (
    <button type="button" aria-label={`Add ${stay.roomName} to tour`}
      onClick={() => {
        updateTour((all) => addStay(all, stay, new Date().toISOString().slice(0, 10)));
        router.push("/tour");
      }}
      className="shrink-0 cursor-pointer rounded bg-ink px-5 py-2 text-sm text-white transition hover:bg-oxblood">
      Add to tour
    </button>
  );
}
