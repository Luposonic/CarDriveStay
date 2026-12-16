// MapLibre loads its tile worker from a separate file, which the bundler doesn't emit.
// Copy the installed version into public/ so the map can load it from our own origin.
import { copyFileSync, mkdirSync } from "node:fs";
mkdirSync("public/vendor", { recursive: true });
copyFileSync("node_modules/maplibre-gl/dist/maplibre-gl-worker.mjs", "public/vendor/maplibre-gl-worker.mjs");
