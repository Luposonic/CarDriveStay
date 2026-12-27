"use client";
import { useState, type ReactNode } from "react";

/** Shows one homepage search box at a time. Both stay mounted, so switching keeps anything already entered. */
export function SearchSwitcher({ chat, classic }: { chat: ReactNode; classic: ReactNode }) {
  const [isClassic, setIsClassic] = useState(false);
  return (
    <>
      <div hidden={isClassic}>{chat}</div>
      <div hidden={!isClassic}>{classic}</div>
      <button type="button" onClick={() => setIsClassic(!isClassic)}
        className="mt-4 cursor-pointer pl-3 text-sm text-stone-600 hover:text-stone-900">
        {isClassic ? "Or use AI chat search style" : "Or use classic search style"} <span aria-hidden>›</span>
      </button>
    </>
  );
}
