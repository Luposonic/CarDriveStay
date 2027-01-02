import { beforeEach, describe, expect, it, vi } from "vitest";

// A scripted model: first it sets a tour (one invented hotel, then a valid one), then it replies.
const create = vi.fn();
vi.mock("@anthropic-ai/sdk", () => {
  class APIError extends Error { status = 500; }
  class Anthropic { beta = { messages: { create } }; static APIError = APIError; static AuthenticationError = class extends APIError {}; static RateLimitError = class extends APIError {}; }
  return { default: Anthropic };
});
vi.mock("@/providers/liteapi/tour-rates", () => ({ rateCuratedHotels: vi.fn() }));

import { plan } from "@/server/planner";

const tool = (id: string, name: string, input: unknown) => ({ type: "tool_use", id, name, input });

describe("planner loop", () => {
  beforeEach(() => { create.mockReset(); process.env.ANTHROPIC_API_KEY = "test"; });

  it("only accepts curated hotels and returns the validated tour", async () => {
    create
      .mockResolvedValueOnce({ stop_reason: "tool_use", content: [tool("a", "set_tour", { adults: 2, rooms: 1, stops: [{ hotel_id: "ritz-paris", checkin: "2027-05-10", checkout: "2027-05-12" }] })] })
      .mockResolvedValueOnce({ stop_reason: "tool_use", content: [tool("b", "set_tour", { adults: 2, rooms: 1, stops: [{ hotel_id: "lp5380c", checkin: "2027-05-10", checkout: "2027-05-12" }, { hotel_id: "lp6556b87d", checkin: "2027-05-12", checkout: "2027-05-14" }] })] })
      .mockResolvedValueOnce({ stop_reason: "end_turn", content: [{ type: "text", text: "Two stops, Chianti then the Dolomites." }] });

    const r = await plan([{ role: "user", text: "Tuscany then mountains" }], undefined, new Date("2026-12-16T00:00:00Z"));
    expect(r.reply).toBe("Two stops, Chianti then the Dolomites.");
    expect(r.tour?.stops.map((s) => s.hotelId)).toEqual(["lp5380c", "lp6556b87d"]);
    // The invented hotel came back to the model as an error.
    const second = create.mock.calls[1][0].messages[2].content[0];
    expect(second.is_error).toBe(true);
    expect(second.content).toMatch(/not on the curated hotel list/);
    expect(create.mock.calls[0][0].model).toBe("claude-opus-5-5");
  });

  it("never tells visitors about a missing key", async () => {
    delete process.env.ANTHROPIC_API_KEY;
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const e = await plan([{ role: "user", text: "Tuscany" }], undefined).catch((x) => x);
    expect(e).toMatchObject({ status: 503, unavailable: true });
    expect(e.userMessage).not.toMatch(/key|configur|server/i);
    log.mockRestore();
  });
});
