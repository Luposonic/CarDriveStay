import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { allTourHotels, crowKm, nightsBetween, tourHotel, validateTour, type Tour } from "@/domain/tour";
import { parseSearch } from "@/lib/search-params";
import { rateCuratedHotels } from "@/providers/liteapi/tour-rates";

/** Overridable so the model can change without a deploy. Default per Anthropic's current guidance. */
const MODEL = process.env.PLANNER_MODEL || "claude-opus-5-5";
const MAX_TOOL_ROUNDS = 6;

export type ChatTurn = { role: "user" | "assistant"; text: string };
export type PlannerResult = { reply: string; tour?: Tour };

/** Shown to visitors, so it never mentions configuration. The cause goes to the server log. */
const UNAVAILABLE = "The AI planner isn't available just now.";

export const plannerConfigured = () => !!process.env.ANTHROPIC_API_KEY;

export class PlannerError extends Error {
  /** `unavailable`: the planner can't run at all (no key, or a rejected one), so retrying won't help. */
  constructor(public userMessage: string, public status = 500, public unavailable = false) {
    super(userMessage);
  }
}

function catalogue(): string {
  return allTourHotels()
    .map((h) =>
      [
        `- id: ${h.id}`,
        `  name: ${h.name}`,
        `  region: ${h.regionName} (${h.region}), town: ${h.town}`,
        h.coords ? `  coords: ${h.coords.lat.toFixed(3)}, ${h.coords.lng.toFixed(3)}` : null,
        `  parking (${h.parking.evidence} evidence, unverified with hotel): ${h.parking.note}`,
        `  drives nearby: ${h.drives.join("; ")}`,
      ].filter(Boolean).join("\n"),
    )
    .join("\n");
}

const SYSTEM = `You are the trip planner for Car Drive Stay, a booking site for people touring by car (car clubs, enthusiast groups, couples on a driving holiday). You chat in a narrow side panel next to a map and an itinerary.

Your job: understand the trip (where, when, how many people, how many rooms, how many nights, what kind of driving), then build a multi-stop tour from the hotel list below and put it on the map with set_tour.

Hard rules:
- Only ever suggest hotels from this list, by their id. Never invent or mention other hotels. If nothing fits, say so plainly.
- Never state a price or availability you did not get from check_rates in this conversation. Sandbox rates are patchy, so missing rates are common; say so and suggest nearby dates or another stop.
- Ask about rooms, not rooms: two friends sharing a car may want a room each. Rooms can't exceed people, and at most 4 people per room.
- Museums, factories and circuits near a hotel can shape the route, but this site books hotels only. Never say or imply you can book tickets, factory tours or track time; tell people to arrange those directly and check opening days.
- Parking notes are unverified with the hotels. Don't overstate them.
- Drive times you give before the map shows them are rough. The map draws the real driving route.

How to behave:
- Be brief and warm, like a well-travelled friend. 2 to 5 short sentences, or a short list with "- " bullets. Plain text only: no headings, no tables, no bold.
- Never use an em dash. Use an en dash or a comma instead.
- Propose something concrete early rather than asking many questions. If dates or party size are missing, assume 2 people in 1 room and a start about a month out, say you assumed it, and invite changes.
- When you propose or change a tour, call set_tour with the full ordered list of stops (check-in of each stop = check-out of the previous unless the user wants gaps). Then check rates for each stop's dates.
- The current tour on screen is given to you with each message. The user can also edit it by hand; respect their edits.
- Booking is per hotel: each stop on the itinerary has its own "Book" button. There is no single checkout for the whole tour yet.

Hotel list (the only hotels you may use):
${catalogue()}

Rough straight-line distances (km) between hotels, for planning only:
${distanceTable()}`;

function distanceTable(): string {
  const hs = allTourHotels().filter((h) => h.coords);
  const rows: string[] = [];
  for (let i = 0; i < hs.length; i++)
    for (let j = i + 1; j < hs.length; j++) rows.push(`${hs[i].name} – ${hs[j].name}: ${crowKm(hs[i].coords!, hs[j].coords!)}`);
  return rows.join("\n");
}

const TOOLS: Anthropic.Beta.BetaTool[] = [
  {
    name: "check_rates",
    description:
      "Get live room rates from the hotel supplier for one or more listed hotels on one set of dates. Returns the cheapest total for the whole stay (all rooms) or null when there is no rate. Call once per distinct date range.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        hotel_ids: { type: "array", items: { type: "string" }, description: "Hotel ids from the list." },
        checkin: { type: "string", description: "YYYY-MM-DD" },
        checkout: { type: "string", description: "YYYY-MM-DD" },
        adults: { type: "integer" },
        rooms: { type: "integer", description: "Number of hotel rooms." },
      },
      required: ["hotel_ids", "checkin", "checkout", "adults", "rooms"],
    },
  },
  {
    name: "set_tour",
    description:
      "Replace the tour shown on the user's map and itinerary. Give every stop in driving order. Use this whenever you propose or change the route.",
    strict: true,
    input_schema: {
      type: "object",
      additionalProperties: false,
      properties: {
        adults: { type: "integer" },
        rooms: { type: "integer" },
        stops: {
          type: "array",
          items: {
            type: "object",
            additionalProperties: false,
            properties: {
              hotel_id: { type: "string" },
              checkin: { type: "string", description: "YYYY-MM-DD" },
              checkout: { type: "string", description: "YYYY-MM-DD" },
            },
            required: ["hotel_id", "checkin", "checkout"],
          },
        },
      },
      required: ["adults", "rooms", "stops"],
    },
  },
];

function describeTour(tour: Tour | undefined): string {
  if (!tour || !tour.stops.length) return "The tour is empty.";
  const lines = tour.stops.map((s, i) => {
    const h = tourHotel(s.hotelId);
    return `${i + 1}. ${h?.name ?? s.hotelId} (id ${s.hotelId}), ${s.checkin} to ${s.checkout}, ${nightsBetween(s.checkin, s.checkout)} nights`;
  });
  return `Party: ${tour.adults} people in ${tour.rooms} room(s).\n${lines.join("\n")}`;
}

type ToolInput = Record<string, unknown>;

async function runTool(name: string, input: ToolInput, state: { tour?: Tour }): Promise<{ content: string; isError?: boolean }> {
  if (name === "check_rates") {
    const ids = Array.isArray(input.hotel_ids) ? input.hotel_ids.filter((x): x is string => typeof x === "string").slice(0, allTourHotels().length) : [];
    const p = parseSearch({ checkin: String(input.checkin), checkout: String(input.checkout), adults: String(input.adults), rooms: String(input.rooms) });
    if (!p.ok) return { content: p.error, isError: true };
    const unknown = ids.filter((id) => !tourHotel(id));
    if (unknown.length) return { content: `Not on the hotel list: ${unknown.join(", ")}`, isError: true };
    try {
      const { offers, sandbox } = await rateCuratedHotels({ hotelIds: ids, checkin: p.value.checkin, checkout: p.value.checkout, occupancies: p.value.occupancies, nights: p.value.nights });
      const out = Object.entries(offers).map(([id, o]) => ({
        hotel_id: id,
        hotel: tourHotel(id)?.name,
        total: o ? `${o.total.amount} ${o.total.currency}` : null,
        per_night: o ? `${o.perNight.amount} ${o.perNight.currency}` : null,
        room: o?.roomName ?? null,
        refundable: o?.refundable ?? null,
      }));
      return { content: JSON.stringify({ checkin: p.value.checkin, checkout: p.value.checkout, rooms: p.value.rooms, sandbox, results: out }) };
    } catch (e) {
      console.error("[planner] rates failed", e instanceof Error ? e.message : e);
      return { content: "The supplier didn't answer. Try again shortly.", isError: true };
    }
  }
  if (name === "set_tour") {
    const stops = Array.isArray(input.stops) ? input.stops : [];
    const v = validateTour({
      adults: input.adults,
      rooms: input.rooms,
      stops: stops.map((s: { hotel_id?: unknown; checkin?: unknown; checkout?: unknown }) => ({ hotelId: s?.hotel_id, checkin: s?.checkin, checkout: s?.checkout })),
    });
    if (!v.ok) return { content: v.errors.join("\n"), isError: true };
    state.tour = v.tour;
    return { content: `Tour updated on the user's screen.\n${describeTour(v.tour)}` };
  }
  return { content: `Unknown tool ${name}`, isError: true };
}

export async function plan(history: ChatTurn[], current: Tour | undefined, today = new Date()): Promise<PlannerResult> {
  if (!plannerConfigured()) {
    console.error("[planner] ANTHROPIC_API_KEY is not set");
    throw new PlannerError(UNAVAILABLE, 503, true);
  }
  const client = new Anthropic();
  const last = history.at(-1);
  if (!last || last.role !== "user") throw new PlannerError("Nothing to answer.", 400);

  const messages: Anthropic.Beta.BetaMessageParam[] = history.slice(0, -1).map((t) => ({ role: t.role, content: t.text }));
  messages.push({
    role: "user",
    content: [
      { type: "text", text: last.text },
      { type: "text", text: `<app_state>\nToday is ${today.toISOString().slice(0, 10)}.\nCurrent tour on screen:\n${describeTour(current)}\n</app_state>` },
    ],
  });

  const state: { tour?: Tour } = {};
  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    let res: Anthropic.Beta.BetaMessage;
    try {
      res = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: { effort: "low" },
        system: SYSTEM,
        tools: TOOLS,
        messages,
      });
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) {
        console.error("[planner] ANTHROPIC_API_KEY was rejected");
        throw new PlannerError(UNAVAILABLE, 503, true);
      }
      if (e instanceof Anthropic.RateLimitError) throw new PlannerError("The planner is busy. Try again in a moment.", 429);
      if (e instanceof Anthropic.APIError) {
        console.error("[planner] API error", e.status, e.message);
        throw new PlannerError("The planner hit a problem. Try again in a moment.", 502);
      }
      throw e;
    }

    if (res.stop_reason === "refusal") return { reply: "I can't help with that one. Ask me about a driving trip and I'll plan it.", tour: state.tour };

    const text = res.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    const calls = res.content.filter((b): b is Anthropic.Beta.BetaToolUseBlock => b.type === "tool_use");
    if (res.stop_reason !== "tool_use" || !calls.length) {
      return { reply: text || "Done. Have a look at the map.", tour: state.tour };
    }

    messages.push({ role: "assistant", content: res.content });
    const results = await Promise.all(calls.map(async (c) => {
      const r = await runTool(c.name, (c.input ?? {}) as ToolInput, state);
      return { type: "tool_result" as const, tool_use_id: c.id, content: r.content, ...(r.isError ? { is_error: true } : {}) };
    }));
    messages.push({ role: "user", content: results });
  }
  return { reply: "I've set out the tour. Ask me to change anything.", tour: state.tour };
}
