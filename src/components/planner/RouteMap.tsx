"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useRef, useState } from "react";
import type { Map as MLMap, Marker } from "maplibre-gl";

type Pt = { id: string; name: string; lat: number; lng: number };
export type Leg = { km: number; minutes: number };

// Free, keyless services. Both are fine for a demo; see README for limits before real traffic.
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const OSRM = "https://router.project-osrm.org/route/v1/driving/";

/**
 * Map of every curated hotel, with the tour's stops numbered and joined by the driving route.
 * Reports each leg's driving time, or null when routing failed and straight lines are shown.
 */
export function RouteMap({ hotels, stops, onLegs, onAdd }: {
  hotels: Pt[]; stops: Pt[]; onLegs: (legs: Leg[] | null) => void; onAdd: (id: string) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const markers = useRef<Marker[]>([]);
  const [ready, setReady] = useState(false);
  const [routed, setRouted] = useState<{ key: string; ok: boolean }>({ key: "", ok: true });
  // Keep callbacks fresh without re-running the effects.
  const cb = useRef({ onLegs, onAdd });
  useEffect(() => { cb.current = { onLegs, onAdd }; });

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const ml = await import("maplibre-gl");
      if (cancelled || !box.current) return;
      ml.setWorkerUrl(`/vendor/maplibre-gl-worker.mjs?v=${ml.getVersion()}`);
      const m = new ml.Map({ container: box.current, style: STYLE, center: [9.5, 45], zoom: 4.6, attributionControl: { compact: true } });
      m.addControl(new ml.NavigationControl({ showCompass: false }), "top-right");
      m.on("load", () => {
        m.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        m.addLayer({ id: "route-casing", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" }, paint: { "line-color": "#ffffff", "line-width": 7 } });
        m.addLayer({
          id: "route", type: "line", source: "route", layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#1c1917", "line-width": 3.5, "line-dasharray": ["case", ["==", ["get", "approx"], true], ["literal", [2, 2]], ["literal", [1, 0]]] },
        });
        setReady(true);
      });
      map.current = m;
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
    };
  }, []);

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
        el.className = "h-3.5 w-3.5 rounded-full border-2 border-white bg-stone-400 shadow";
        const pop = document.createElement("div");
        pop.className = "space-y-1.5 p-0.5 text-[13px]";
        const name = document.createElement("p");
        name.className = "font-medium text-stone-900";
        name.textContent = h.name;
        const add = document.createElement("button");
        add.type = "button";
        add.className = "rounded-full bg-stone-900 px-3 py-1 text-xs text-white";
        add.textContent = "Add to tour";
        add.onclick = () => cb.current.onAdd(h.id);
        pop.append(name, add);
        markers.current.push(new ml.Marker({ element: el }).setLngLat([h.lng, h.lat]).setPopup(new ml.Popup({ offset: 10, closeButton: false }).setDOMContent(pop)).addTo(m));
      }
      stops.forEach((s, i) => {
        const el = document.createElement("div");
        el.title = s.name;
        el.className = "flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-stone-900 text-xs font-semibold text-white shadow-lg";
        el.textContent = String(i + 1);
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

  // Driving route.
  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const src = m.getSource("route") as import("maplibre-gl").GeoJSONSource | undefined;
    const ctrl = new AbortController();
    const straight = () => src?.setData({ type: "Feature", properties: { approx: true }, geometry: { type: "LineString", coordinates: stops.map((s) => [s.lng, s.lat]) } });
    if (stops.length < 2) {
      src?.setData({ type: "FeatureCollection", features: [] });
      cb.current.onLegs([]);
      return;
    }
    cb.current.onLegs([]);
    straight();
    fetch(`${OSRM}${stops.map((s) => `${s.lng},${s.lat}`).join(";")}?overview=full&geometries=geojson`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`OSRM ${r.status}`))))
      .then((j: { code: string; routes?: { geometry: GeoJSON.LineString; legs: { distance: number; duration: number }[] }[] }) => {
        const route = j.routes?.[0];
        if (j.code !== "Ok" || !route) throw new Error(j.code);
        src?.setData({ type: "Feature", properties: { approx: false }, geometry: route.geometry });
        cb.current.onLegs(route.legs.map((l) => ({ km: Math.round(l.distance / 1000), minutes: Math.round(l.duration / 60) })));
        setRouted({ key: stopKey, ok: true });
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return;
        console.warn("[map] routing failed, showing straight lines", e);
        cb.current.onLegs(null);
        setRouted({ key: stopKey, ok: false });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stopKey]);

  const routing = stops.length < 2 ? "idle" : routed.key !== stopKey ? "loading" : routed.ok ? "ok" : "fallback";
  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl border border-stone-200 bg-stone-100">
      <div ref={box} className="h-full w-full" />
      {routing === "loading" && <Badge>Working out the driving route…</Badge>}
      {routing === "fallback" && <Badge>Couldn&apos;t load the driving route. Showing straight lines.</Badge>}
      {!ready && <div className="absolute inset-0 flex items-center justify-center text-sm text-stone-500">Loading map…</div>}
    </div>
  );
}

function Badge({ children }: { children: React.ReactNode }) {
  return <span className="absolute top-3 left-3 rounded-full bg-white/95 px-3 py-1 text-[11px] text-stone-700 shadow">{children}</span>;
}
