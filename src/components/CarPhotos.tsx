/**
 * Car photography for the About page. These are not hotels on our list, so they never sit next to a hotel's name. All images are free under the Unsplash License
 * (https://unsplash.com/license) and hotlinked from Unsplash's CDN with photographer credit.
 */
type Photo = { src: string; alt: string; credit: string; profile: string; page: string; place?: string };

const PHOTOS: Photo[] = [
  {
    src: "photo-1790181397214-544e43d2f8c8",
    alt: "A cream classic sports car parked outside a historic mountain-pass hotel",
    credit: "Lawrence Chismorie",
    profile: "lawrnsky",
    page: "Lax4su-y5xE",
    place: "Hotel Belvedere, Furka Pass",
  },
  {
    src: "photo-1788982201284-5e868780f38a",
    alt: "Red grand tourers lined up on a hotel lawn beneath mountains",
    credit: "Nathan Vanden Heuvel",
    profile: "nathanvandenheuvel",
    page: "51pqWTiEInE",
  },
  {
    src: "photo-1780945008795-f655806f0806",
    alt: "A group of sports cars parked outside an old alpine hotel",
    credit: "Christopher Politano",
    profile: "poli_graphy",
    page: "E4AUjCVzznA",
    place: "Swiss Alps",
  },
];

const UTM = "utm_source=car_drive_stay&utm_medium=referral";
const url = (id: string, w: number) => `https://images.unsplash.com/${id}?w=${w}&q=75&auto=format&fit=crop`;

/** Three photos in a row, credited underneath as Unsplash asks. */
export function CarPhotos() {
  return (
    <div className="mt-12 grid gap-4 sm:grid-cols-3 sm:gap-7">
      {PHOTOS.map((p) => (
        <figure key={p.src}>
          <div className="aspect-[4/3] overflow-hidden rounded-[3px] bg-sand">
            {/* Unsplash's CDN resizes and serves modern formats, so a plain img with srcset is enough. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url(p.src, 900)} srcSet={[600, 900, 1400].map((w) => `${url(p.src, w)} ${w}w`).join(", ")}
              sizes="(min-width: 640px) 33vw, 100vw" alt={p.alt} loading="lazy" className="h-full w-full object-cover" />
          </div>
          <figcaption className="mt-2.5 border-t border-line pt-2 text-[13px] text-ink/70">
            {p.place && <>{p.place}. </>}Photo by{" "}
            <a className="hover:underline" href={`https://unsplash.com/@${p.profile}?${UTM}`} target="_blank" rel="noopener">{p.credit}</a> on{" "}
            <a className="hover:underline" href={`https://unsplash.com/photos/${p.page}?${UTM}`} target="_blank" rel="noopener">Unsplash</a>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
