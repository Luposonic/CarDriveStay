import Image from "next/image";

/** Fills its (positioned) parent. Photos on LiteAPI's own CDN are resized by next/image; other supplier hosts vary, so they load as they are. */
export function HotelPhoto({ url, alt, sizes, eager, position, className = "" }: {
  url: string; alt: string; sizes: string; eager?: boolean; position?: string; className?: string;
}) {
  const cls = `object-cover ${className}`;
  if (url.startsWith("https://static.cupid.travel/hotels/")) {
    return <Image src={url} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : "auto"} className={cls} style={{ objectPosition: position }} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} className={`absolute inset-0 h-full w-full ${cls}`} style={{ objectPosition: position }} />;
}
