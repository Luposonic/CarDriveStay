import type { Metadata } from "next";
import { Trips } from "@/components/tour/Trips";

export const metadata: Metadata = { title: "Your trips · Car Drive Stay" };

export default function TripsPage() {
  return <Trips />;
}
