import { Suspense } from "react";
import { redirect } from "next/navigation";

/** The old rooms page. Rooms now open over the map, so links to it lead there. */
export default function StayPage(props: PageProps<"/stays/[hotelId]">) {
  return <Suspense><ToSearch {...props} /></Suspense>;
}

async function ToSearch({ params, searchParams }: PageProps<"/stays/[hotelId]">): Promise<never> {
  const [{ hotelId }, sp] = await Promise.all([params, searchParams]);
  const q = new URLSearchParams({ hotel: hotelId });
  for (const k of ["region", "checkin", "checkout", "adults", "rooms", "cars"]) if (typeof sp[k] === "string") q.set(k, sp[k]);
  redirect(`/search?${q}`);
}
