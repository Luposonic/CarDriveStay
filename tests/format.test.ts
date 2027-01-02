import { describe, expect, it } from "vitest";
import { phoneNumber, postalAddress, shortRange } from "@/lib/format";

describe("postalAddress", () => {
  it("adds the postcode and town only when the street line lacks them", () => {
    expect(postalAddress({ address: "Via Meisules 43", zip: "39048", city: "Selva di Val Gardena" })).toBe("Via Meisules 43, 39048 Selva di Val Gardena");
    expect(postalAddress({ address: "3001 Route des Hauts du Camp, Le Castellet, Var, 83330", zip: "83330", city: "Le Castellet" })).toBe("3001 Route des Hauts du Camp, Le Castellet, Var, 83330");
    expect(postalAddress({ zip: "39048" })).toBeUndefined();
  });
});

describe("phoneNumber", () => {
  it("marks numbers as international and leaves blanks out", () => {
    expect(phoneNumber("33-4-94 98 37 77")).toBe("+33 4 94 98 37 77");
    expect(phoneNumber("+39 0577 570570")).toBe("+39 0577 570570");
    expect(phoneNumber("")).toBeUndefined();
  });
});

describe("shortRange", () => {
  it("names the month once when both dates share it", () => {
    expect(shortRange("2027-05-11", "2027-05-13")).toBe("11 – 13 May");
    expect(shortRange("2027-05-11", "2027-05-13", true)).toBe("Tue 11 – Thu 13 May");
    expect(shortRange("2027-05-28", "2027-06-03")).toBe("28 May – 3 Jun");
  });
});
