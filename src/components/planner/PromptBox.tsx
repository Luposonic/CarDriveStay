"use client";
import { useRef } from "react";
import Form from "next/form";
import { SendButton } from "@/components/SendButton";

const EXAMPLES: [label: string, prompt: string][] = [
  ["Tuscany", "A long weekend in Tuscany for 2, one car, with the Chiantigiana on the way"],
  ["Dolomites", "Four nights in the Dolomites for 4 of us in 2 cars, to drive the Sella Ronda"],
  ["Provence", "A week in Provence for 2, near Circuit Paul Ricard and the Verdon gorge"],
];

/** Homepage entry to the planner: a GET form, so it works before JS loads. JS adds Enter to send and the example chips. */
export function PromptBox() {
  const field = useRef<HTMLTextAreaElement>(null);
  return (
    <>
      <Form action="/plan" className="relative rounded border border-line bg-white shadow-[0_12px_40px_-24px_rgba(50,48,43,0.4)] focus-within:border-ink">
        <textarea ref={field} name="q" required rows={4} maxLength={2000} aria-label="Describe the drive you have in mind"
          placeholder="e.g. A week from Tuscany up to the Dolomites in May, 4 of us in 2 cars"
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); }
          }}
          className="block w-full resize-none bg-transparent px-5 pt-4 pb-14 text-[17px] leading-relaxed outline-none placeholder:text-ink/60" />
        <SendButton label="Plan my tour" className="absolute right-3 bottom-3" />
      </Form>
      <div className="mt-4 flex flex-wrap items-center gap-2.5">
        <span className="eyebrow text-ink/70">Try:</span>
        {EXAMPLES.map(([label, prompt]) => (
          <button key={label} type="button" onClick={() => { if (field.current) { field.current.value = prompt; field.current.focus(); } }}
            className="eyebrow cursor-pointer rounded border border-line bg-sand px-3 py-1 hover:border-ink">
            {label}
          </button>
        ))}
      </div>
      <p className="mt-4 text-[15px] text-ink/80">I&apos;ll plan the stops, check live rates and map the route.</p>
    </>
  );
}
