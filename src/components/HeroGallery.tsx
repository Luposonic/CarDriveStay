/**
 * Car-and-hotel photography for the homepage. All images are free under the Unsplash License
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
    src: "photo-1748944187123-70b412d834e1",
    alt: "A grey classic coupe parked in front of a grand lit entrance",
    credit: "Aleksandr Zaitsev",
    profile: "anwaltzzz",
    page: "PUroFTqfPAQ",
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

function Tile({ p, className, eager }: { p: Photo; className: string; eager?: boolean }) {
  return (
    <figure className={`group relative overflow-hidden rounded-3xl bg-stone-200 ${className}`}>
      {/* Unsplash's CDN resizes and serves modern formats, so a plain img with srcset is enough. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={url(p.src, 900)}
        srcSet={[600, 900, 1400].map((w) => `${url(p.src, w)} ${w}w`).join(", ")}
        sizes="(min-width: 1024px) 24vw, 50vw"
        alt={p.alt}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : "auto"}
        className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
      />
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-4 pt-10 pb-3 text-white">
        {p.place && <p className="text-sm font-medium">{p.place}</p>}
        <p className="pointer-events-auto text-[11px] text-white/75">
          Photo by{" "}
          <a className="underline-offset-2 hover:underline" href={`https://unsplash.com/@${p.profile}?${UTM}`} target="_blank" rel="noopener">{p.credit}</a>
          {" "}on{" "}
          <a className="underline-offset-2 hover:underline" href={`https://unsplash.com/photos/${p.page}?${UTM}`} target="_blank" rel="noopener">Unsplash</a>
        </p>
      </figcaption>
    </figure>
  );
}

export function HeroGallery() {
  const [a, b, c, d] = PHOTOS;
  return (
    <div className="grid h-full grid-cols-2 gap-3 sm:gap-4">
      <div className="flex flex-col gap-3 sm:gap-4">
        <Tile p={a} eager className="aspect-[3/4] lg:aspect-auto lg:flex-[1.45]" />
        <Tile p={c} className="aspect-[4/3] lg:aspect-auto lg:flex-1" />
      </div>
      <div className="flex flex-col gap-3 pt-10 sm:gap-4 sm:pt-16">
        <Tile p={b} eager className="aspect-[4/3] lg:aspect-auto lg:flex-1" />
        <Tile p={d} className="aspect-[3/4] lg:aspect-auto lg:flex-[1.45]" />
      </div>
    </div>
  );
}
