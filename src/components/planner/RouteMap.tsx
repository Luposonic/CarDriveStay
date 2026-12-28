"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { Marker } from "maplibre-gl";
import { useMap, useRoute, type Leg, type Pt, type Routing } from "./map-hooks";

export type { Leg };

/**
 * Map of every curated hotel, with the tour's stops numbered and joined by the driving route.
 * Reports each leg's driving time, or null when routing failed and straight lines are shown.
 */
export function RouteMap({ hotels, stops, onLegs, onAdd, addLabel = "Add to tour", named }: {
  hotels: Pt[]; stops: Pt[]; onLegs: (legs: Leg[] | null) => void; onAdd: (id: string) => void;
  /** Button text in the pop-up for hotels not on the tour. */
  addLabel?: string;
  /** Show each stop's hotel name beside its pin. */
  named?: boolean;
}) {
  const { box, map, ready } = useMap();
  const routing = useRoute(map, ready, stops, onLegs);
  const markers = useRef<Marker[]>([]);
  // Keep the callback fresh without re-running the effects.
  const cb = useRef(onAdd);
  useEffect(() => { cb.current = onAdd; });

  const stopKey = stops.map((s) => s.id).join(",");
  const hotelKey = hotels.map((h) => h.id).join(",");

  // Markers and framing.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    let cancelled = false;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled) return;
      markers.current.forEach((mk) => mk.remove());
      markers.current = [];
      const inTour = new Set(stops.map((s) => s.id));
      for (const h of hotels) {
        if (inTour.has(h.id)) continue;
        const el = document.createElement("button");
        el.type = "button";
        el.title = h.name;
        el.className = "h-3.5 w-3.5 rounded-full border-2 border-white bg-ink/40 shadow";
        const pop = document.createElement("div");
        pop.className = "space-y-1.5 p-0.5 text-[13px]";
        const name = document.createElement("p");
        name.className = "font-medium text-ink";
        name.textContent = h.name;
        const add = document.createElement("button");
        add.type = "button";
        add.className = "rounded bg-ink px-3 py-1 text-xs text-white";
        add.textContent = addLabel;
        add.onclick = () => cb.current(h.id);
        pop.append(name, add);
        markers.current.push(new ml.Marker({ element: el }).setLngLat([h.lng, h.lat]).setPopup(new ml.Popup({ offset: 10, closeButton: false }).setDOMContent(pop)).addTo(m));
      }
      stops.forEach((s, i) => {
        const el = document.createElement("div");
        el.title = s.name;
        el.className = "flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-ink text-xs font-semibold text-white shadow-lg";
        el.textContent = String(i + 1);
        if (named) {
          const tag = document.createElement("span");
          tag.className = "absolute top-1/2 left-full ml-1.5 -translate-y-1/2 whitespace-nowrap rounded-[3px] bg-oxblood px-2 py-1 text-xs font-normal text-white";
          tag.textContent = s.name;
          el.classList.replace("bg-ink", "bg-oxblood");
          el.append(tag);
        }
        markers.current.push(new ml.Marker({ element: el }).setLngLat([s.lng, s.lat]).addTo(m));
      });
      const frame = stops.length ? stops : hotels;
      if (frame.length === 1) m.easeTo({ center: [frame[0].lng, frame[0].lat], zoom: 8 });
      else if (frame.length) {
        const b = new ml.LngLatBounds();
        frame.forEach((p) => b.extend([p.lng, p.lat]));
        m.fitBounds(b, { padding: 60, maxZoom: 9, duration: 600 });
      }
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stopKey, hotelKey]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded border border-line bg-sand">
      <div ref={box} className="h-full w-full" />
      <RoutingBadge routing={routing} />
      {!ready && <div className="absolute inset-0 flex items-center justify-center text-sm text-ink/70">Loading map…</div>}
    </div>
  );
}

export function RoutingBadge({ routing }: { routing: Routing }) {
  const text = routing === "loading" ? "Working out the driving route…" : routing === "fallback" ? "Couldn't load the driving route. Showing straight lines." : undefined;
  return text ? <span role="status" className="absolute top-3 left-3 rounded bg-white/95 px-3 py-1 text-[11px] text-ink/80 shadow">{text}</span> : null;
}
