export type Contact = { address?: string; phone?: string };

/** A hotel's address and phone. Shows only what the supplier has on record. */
export function ContactLine({ contact }: { contact?: Contact }) {
  if (!contact?.address && !contact?.phone) return null;
  return (
    <p className="mt-0.5 text-sm leading-relaxed text-ink/70">
      {contact.address}{contact.address && contact.phone && " · "}
      {contact.phone && <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`} className="whitespace-nowrap underline decoration-line underline-offset-4 hover:text-oxblood">{contact.phone}</a>}
    </p>
  );
}
