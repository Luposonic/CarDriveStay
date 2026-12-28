"use client";
import { useEffect, useRef, useState } from "react";
import type { Map as MLMap } from "maplibre-gl";

export type Pt = { id: string; name: string; lat: number; lng: number };
export type Leg = { km: number; minutes: number };
export type Routing = "idle" | "loading" | "ok" | "fallback";

// Free, keyless services. Both are fine for a demo; see README for limits before real traffic.
const STYLE = "https://tiles.openfreemap.org/styles/positron";
const OSRM = "https://router.project-osrm.org/route/v1/driving/";

/** A MapLibre map in `box`, with an empty route layer. `ready` turns true once it can take markers and routes. */
export function useMap() {
  const box = useRef<HTMLDivElement>(null);
  const map = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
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
          paint: { "line-color": "#32302b", "line-width": 3.5, "line-dasharray": ["case", ["==", ["get", "approx"], true], ["literal", [2, 2]], ["literal", [1, 0]]] },
        });
        setReady(true);
      });
      map.current = m;
    })();
    return () => {
      cancelled = true;
      map.current?.remove();
      map.current = null;
      // Next keeps a page it navigates away from and re-runs its effects on return, so the new map must load again.
      setReady(false);
    };
  }, []);
  return { box, map, ready };
}

/**
 * Draws the driving route through `stops` and reports each leg: [] while loading or with under two stops,
 * null when routing failed and straight lines are shown.
 */
export function useRoute(map: React.RefObject<MLMap | null>, ready: boolean, stops: Pt[], onLegs: (legs: Leg[] | null) => void): Routing {
  const [routed, setRouted] = useState<{ key: string; ok: boolean }>({ key: "", ok: true });
  const cb = useRef(onLegs);
  useEffect(() => { cb.current = onLegs; });
  const stopKey = stops.map((s) => s.id).join(",");

  useEffect(() => {
    const m = map.current;
    if (!ready || !m) return;
    const src = m.getSource("route") as import("maplibre-gl").GeoJSONSource | undefined;
    const ctrl = new AbortController();
    const straight = () => src?.setData({ type: "Feature", properties: { approx: true }, geometry: { type: "LineString", coordinates: stops.map((s) => [s.lng, s.lat]) } });
    cb.current([]);
    if (stops.length < 2) {
      src?.setData({ type: "FeatureCollection", features: [] });
      return;
    }
    straight();
    fetch(`${OSRM}${stops.map((s) => `${s.lng},${s.lat}`).join(";")}?overview=full&geometries=geojson`, { signal: ctrl.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`OSRM ${r.status}`))))
      .then((j: { code: string; routes?: { geometry: GeoJSON.LineString; legs: { distance: number; duration: number }[] }[] }) => {
        const route = j.routes?.[0];
        if (j.code !== "Ok" || !route) throw new Error(j.code);
        src?.setData({ type: "Feature", properties: { approx: false }, geometry: route.geometry });
        cb.current(route.legs.map((l) => ({ km: Math.round(l.distance / 1000), minutes: Math.round(l.duration / 60) })));
        setRouted({ key: stopKey, ok: true });
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return;
        console.warn("[map] routing failed, showing straight lines", e);
        cb.current(null);
        setRouted({ key: stopKey, ok: false });
      });
    return () => ctrl.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stopKey]);

  return stops.length < 2 ? "idle" : routed.key !== stopKey ? "loading" : routed.ok ? "ok" : "fallback";
}
