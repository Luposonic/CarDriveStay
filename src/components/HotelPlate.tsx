import Link from "next/link";
import { HotelPhoto } from "@/components/HotelPhoto";
import type { PagePhoto } from "@/domain/hotel-pages";

/** The site's hotel tile: photo, hairline rule, mono caption, serif name. Photo and name link to the hotel's landing page. */
export function HotelPlate({ href, name, photo, caption, tag, aspect, sizes, eager, headingLevel: H = "h2", children }: {
  href?: string; name: string; photo?: Pick<PagePhoto, "url" | "alt" | "position">; caption: React.ReactNode; tag?: string;
  aspect: string; sizes: string; eager?: boolean; headingLevel?: "h2" | "h3"; children?: React.ReactNode;
}) {
  const image = (
    <span className={`relative block overflow-hidden rounded-[3px] bg-sand ${aspect}`}>
      {photo && <HotelPhoto url={photo.url} alt={photo.alt} position={photo.position} sizes={sizes} eager={eager}
        className="transition duration-700 motion-safe:group-hover:scale-[1.02]" />}
    </span>
  );
  return (
    <article className="group flex flex-col">
      {/* The name below is the accessible link; the photo repeats it for mouse and touch. */}
      {href ? <Link href={href} tabIndex={-1} aria-hidden>{image}</Link> : image}
      <div className="mt-2.5 flex flex-col justify-between gap-x-3 border-t sm:flex-row sm:items-baseline border-line pt-2">
        <p className="eyebrow text-oxblood">{caption}</p>
        {tag && <p className="eyebrow shrink-0 text-ink/70">{tag}</p>}
      </div>
      <H className="mt-1 font-serif text-2xl leading-snug tracking-tight">
        {href ? <Link href={href} className="hover:text-oxblood">{name}</Link> : name}
      </H>
      {children}
    </article>
  );
}
