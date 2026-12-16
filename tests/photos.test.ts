import { describe, expect, it } from "vitest";
import { classifyPhoto, rankPhotos } from "@/domain/photos";

describe("classifyPhoto", () => {
  it.each([
    ["terrace", "outdoor"], ["balance & terrace", "outdoor"], ["outdoor dining", "outdoor"], ["garden", "outdoor"],
    ["swimming pool", "outdoor"], ["balcony", "outdoor"], ["view", "view"], ["view from hotel room", "view"],
    ["hotel building", "exterior"], ["building", "exterior"], ["entrance", "exterior"],
    ["bathroom", "other"], ["hotel room", "other"], ["", "other"], ["spa & wellness", "other"],
  ])("%s -> %s", (caption, kind) => expect(classifyPhoto(caption).kind).toBe(kind));
});

describe("rankPhotos", () => {
  it("leads with outdoor spaces, then exterior, keeping supplier order within a tier", () => {
    const out = rankPhotos([
      { url: "a", caption: "hotel building", isDefault: true },
      { url: "b", caption: "hotel room" },
      { url: "c", caption: "terrace" },
      { url: "d", caption: "garden" },
    ]);
    expect(out.map((p) => p.url)).toEqual(["c", "d", "a", "b"]);
  });
});
