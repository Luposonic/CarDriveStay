/**
 * Choose which supplier photos to lead with. LiteAPI (via Cupid) tags each image with a free-text
 * caption such as "terrace", "garden", "hotel building" or "bathroom". We only have those captions,
 * not the pixels, so this ranks by caption: outdoor spaces first, then the building, then the rest.
 * It can't tell a great terrace from a dull one, and no caption mentions cars.
 */

export type SupplierPhoto = { url: string; caption?: string; isDefault?: boolean };
export type PhotoKind = "outdoor" | "view" | "exterior" | "other";

const RULES: [PhotoKind, number, RegExp][] = [
  ["outdoor", 100, /terrace|rooftop|roof|patio|courtyard|garden|outdoor|pool|poolside|sun ?deck|veranda/],
  ["outdoor", 80, /balcony/],
  ["view", 70, /\bview\b/],
  ["exterior", 60, /hotel building|^building$|exterior|facade|façade|property/],
  ["exterior", 45, /entrance|parking/],
];
// Captions that look outdoor but usually show interiors or close-ups.
const NOT_OUTDOOR = /room|bathroom|hotel room|indoor|spa|food|breakfast/;

export function classifyPhoto(caption: string | undefined): { kind: PhotoKind; score: number } {
  const c = (caption ?? "").toLowerCase().trim();
  if (c.startsWith("view from hotel room")) return { kind: "view", score: 50 };
  for (const [kind, score, re] of RULES) {
    if (re.test(c) && !(kind === "outdoor" && NOT_OUTDOOR.test(c) && !/terrace|garden|pool/.test(c))) return { kind, score };
  }
  return { kind: "other", score: 0 };
}

/** Photos best-first. Stable within a tier, the supplier's default image breaking ties. */
export function rankPhotos(photos: SupplierPhoto[]): (SupplierPhoto & { kind: PhotoKind })[] {
  return photos
    .map((p, i) => {
      const { kind, score } = classifyPhoto(p.caption);
      return { ...p, kind, score: score + (p.isDefault ? 5 : 0), i };
    })
    .sort((a, b) => b.score - a.score || a.i - b.i)
    .map((p) => ({ url: p.url, caption: p.caption, isDefault: p.isDefault, kind: p.kind }));
}

/** Display label for a supplier caption. Fixes a known Cupid typo ("balance & terrace"). */
export function captionLabel(caption: string): string {
  const c = caption.trim().replace(/^balance & terrace$/i, "balcony & terrace");
  return c.charAt(0).toUpperCase() + c.slice(1);
}
