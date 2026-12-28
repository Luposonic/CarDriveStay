import type { Metadata } from "next";
import { TourBuilder } from "@/components/tour/TourBuilder";
import { allTourHotels } from "@/domain/tour";

export const metadata: Metadata = { title: "Your tour · Car Drive Stay" };

export default function TourPage() {
  return <TourBuilder hotels={allTourHotels()} />;
}
