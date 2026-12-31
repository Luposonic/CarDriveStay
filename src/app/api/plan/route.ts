import { NextResponse } from "next/server";
import { plan, PlannerError, type ChatTurn } from "@/server/planner";
import { validateTour } from "@/domain/tour";

const MAX_TURNS = 30;
const MAX_CHARS = 2000;

export async function POST(req: Request) {
  try {
    const b = await req.json().catch(() => null);
    const raw: unknown[] = Array.isArray(b?.messages) ? b.messages : [];
    const history: ChatTurn[] = raw
      .filter((m): m is ChatTurn => !!m && typeof m === "object" && ((m as ChatTurn).role === "user" || (m as ChatTurn).role === "assistant") && typeof (m as ChatTurn).text === "string")
      .slice(-MAX_TURNS)
      .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_CHARS) }));
    // The API needs the history to start with the user.
    while (history[0]?.role === "assistant") history.shift();
    if (!history.length || history.at(-1)!.role !== "user") return NextResponse.json({ error: "Say something first." }, { status: 400 });
    const tour = validateTour(b?.tour);
    return NextResponse.json(await plan(history, tour.ok ? tour.tour : undefined));
  } catch (e) {
    if (e instanceof PlannerError) return NextResponse.json({ error: e.userMessage, unavailable: e.unavailable }, { status: e.status });
    console.error("[plan] unexpected", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
