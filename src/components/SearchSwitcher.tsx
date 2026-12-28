"use client";
import { useState, type ReactNode } from "react";

/** Shows one homepage search box at a time. Both stay mounted, so switching keeps anything already entered. */
export function SearchSwitcher({ chat, classic }: { chat: ReactNode; classic: ReactNode }) {
  const [isClassic, setIsClassic] = useState(false);
  return (
    <>
      <div className="mb-2.5 flex justify-end">
        <button type="button" onClick={() => setIsClassic(!isClassic)}
          className="cursor-pointer text-[15px] underline decoration-line decoration-1 underline-offset-[6px] hover:text-oxblood hover:decoration-oxblood">
          {isClassic ? "Or use AI chat search style" : "Or use classic search style"} <span aria-hidden>›</span>
        </button>
      </div>
      <div hidden={isClassic}>{chat}</div>
      <div hidden={!isClassic}>{classic}</div>
    </>
  );
}
