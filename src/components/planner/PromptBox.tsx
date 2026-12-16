import Form from "next/form";
import { Spark } from "@/components/Chat";

/** Homepage entry to the planner: a plain GET form, so it works before JS loads. */
export function PromptBox() {
  return (
    <Form action="/plan" className="rounded-[28px] border border-stone-200 bg-white p-3 shadow-[0_24px_60px_-24px_rgba(28,25,23,0.35)]">
      <div className="flex items-center gap-3 px-3 pt-2 pb-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-900 text-white" aria-hidden><Spark className="h-4 w-4" /></span>
        <p className="text-[17px] text-stone-800">Where are we driving to?</p>
      </div>
      <textarea name="q" required rows={3} maxLength={2000}
        placeholder="e.g. A week from Tuscany up to the Dolomites in May, 4 of us in 2 cars"
        className="block w-full resize-none rounded-2xl bg-stone-100/70 px-4 py-3 text-[15px] outline-none placeholder:text-stone-400 focus:bg-white focus:ring-1 focus:ring-stone-900" />
      <div className="flex items-center justify-between gap-3 px-2 pt-3 pb-1">
        <p className="text-xs text-stone-500">I&apos;ll plan the stops, check live rates and map the route.</p>
        <button type="submit" aria-label="Plan my tour" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-stone-900 text-white">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M12 19V5M5 12l7-7 7 7" /></svg>
        </button>
      </div>
    </Form>
  );
}
