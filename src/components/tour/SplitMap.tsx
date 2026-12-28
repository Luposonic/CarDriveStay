"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef } from "react";
import type { Marker } from "maplibre-gl";
import { useMap, useRoute, type Leg, type Pt } from "@/components/planner/map-hooks";
import { RoutingBadge } from "@/components/planner/RouteMap";

export type Pin = Pt & { label: string; kind: "priced" | "unpriced" | "added" };

const BASE = "flex min-h-8 cursor-pointer items-center rounded-full border px-3 text-[13px] whitespace-nowrap shadow-md transition-colors";
const LOOK: Record<Pin["kind"] | "active", string> = {
  priced: "border-line bg-white text-ink hover:bg-sand",
  unpriced: "border-line bg-cream text-ink/70 hover:bg-sand",
  added: "border-oxblood bg-oxblood text-white",
  active: "border-ink bg-ink text-white",
};

/** The map half of the split page: a price on every hotel, "Added" on the tour's, and the drive through `route`. */
export function SplitMap({ pins, route, frame, active, onSelect, onLegs }: {
  pins: Pin[];
  /** Hotels to join by road, in order. */
  route: Pt[];
  /** Ids to fit in view. */
  frame: string[];
  /** The hotel picked out in the list. */
  active?: string;
  onSelect: (id: string) => void;
  onLegs: (legs: Leg[] | null) => void;
}) {
  const { box, map, ready } = useMap();
  const routing = useRoute(map, ready, route, onLegs);
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const cb = useRef(onSelect);
  useEffect(() => { cb.current = onSelect; });

  // Pins are made once, then restyled in place, so keyboard focus survives a selection.
  const ids = pins.map((p) => p.id).join();
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    let cancelled = false;
    const made: Marker[] = [];
    const els = buttons.current;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled) return;
      for (const p of pins) {
        const el = document.createElement("button");
        el.type = "button";
        el.addEventListener("click", (e) => { e.stopPropagation(); cb.current(p.id); });
        els.set(p.id, el);
        // MapLibre positions the wrapper, so the button's own classes are free to change.
        const wrap = document.createElement("div");
        wrap.append(el);
        made.push(new ml.Marker({ element: wrap }).setLngLat([p.lng, p.lat]).addTo(m));
      }
      paint();
    })();
    return () => { cancelled = true; made.forEach((k) => k.remove()); els.clear(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, ids]);

  function paint() {
    for (const p of pins) {
      const el = buttons.current.get(p.id);
      if (!el) continue;
      const on = p.id === active && p.kind !== "added";
      el.className = `${BASE} ${LOOK[on ? "active" : p.kind]}`;
      el.textContent = p.label;
      el.setAttribute("aria-label", `${p.name}, ${p.label}`);
      el.title = p.name;
      el.parentElement!.style.zIndex = on ? "3" : p.kind === "added" ? "2" : p.kind === "priced" ? "1" : "0";
    }
  }
  useEffect(paint);

  const frameKey = frame.join();
  useEffect(() => {
    const m = map.current;
    const pts = pins.filter((p) => frame.includes(p.id));
    if (!ready || !m || !pts.length) return;
    let cancelled = false;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled) return;
      const b = new ml.LngLatBounds();
      pts.forEach((p) => b.extend([p.lng, p.lat]));
      const { clientHeight: h, clientWidth: w } = m.getContainer();
      // Extra room at the bottom for the drive card.
      m.fitBounds(b, {
        padding: { top: Math.min(70, h * 0.15), bottom: route.length > 1 ? Math.min(270, h * 0.42) : Math.min(70, h * 0.15), left: Math.min(80, w * 0.15), right: Math.min(80, w * 0.15) },
        maxZoom: 9.5,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600,
      });
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, frameKey, route.length > 1]);

  return (
    <div className="relative isolate h-full w-full overflow-hidden bg-sand">
      <div ref={box} className="h-full w-full" role="region" aria-label="Map of hotels" />
      <RoutingBadge routing={routing} />
      {!ready && <div className="absolute inset-0 flex items-center justify-center text-sm text-ink/70">Loading map…</div>}
    </div>
  );
}
