"use client";
import { useEffect, useRef } from "react";

/** A dialog in the middle of the screen, or a sheet from the bottom on a phone. Esc, the backdrop and the cross all close it. */
export function Modal({ label, onClose, small, children }: { label: string; onClose: () => void; small?: boolean; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    d.showModal();
    // Next hides rather than unmounts a page it leaves, and an open modal would keep the next page inert.
    return () => d.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={label}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClose={() => { if (!ref.current?.open) onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={`sheet mx-auto mt-auto mb-0 max-h-[90svh] w-full max-w-none overflow-hidden rounded-t border border-line bg-cream text-ink backdrop:bg-ink/50 sm:my-auto sm:rounded ${small ? "sm:max-w-md" : "sm:max-w-4xl"}`}>
      <div className="flex max-h-[90svh] flex-col">
        <button type="button" onClick={onClose} aria-label="Close"
          className="absolute top-3 right-3 z-10 flex h-11 w-11 cursor-pointer items-center justify-center rounded border border-line bg-white transition hover:border-ink">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="overflow-y-auto overscroll-contain">{children}</div>
      </div>
    </dialog>
  );
}
