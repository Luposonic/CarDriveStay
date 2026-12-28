"use client";
import { useState } from "react";
import Image from "next/image";

/**
 * Fills its (positioned) parent. Photos on LiteAPI's own CDN are resized by next/image; if the resizer fails
 * (it can time out on a first request, or hit its quota) we load the original. Other supplier hosts load as they are.
 */
export function HotelPhoto({ url, alt, sizes, eager, position, className = "" }: {
  url: string; alt: string; sizes: string; eager?: boolean; position?: string; className?: string;
}) {
  const [resizerFailed, setResizerFailed] = useState(false);
  const cls = `object-cover ${className}`;
  if (url.startsWith("https://static.cupid.travel/hotels/") && !resizerFailed) {
    return (
      <Image src={url} alt={alt} fill sizes={sizes} loading={eager ? "eager" : "lazy"} className={cls} style={{ objectPosition: position }}
        onError={() => setResizerFailed(true)}
        // Catches a failure that happened before hydration, when onError wasn't attached yet.
        ref={(img) => { if (img?.complete && img.currentSrc && img.naturalWidth === 0) setResizerFailed(true); }} />
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt={alt} loading={eager ? "eager" : "lazy"} className={`absolute inset-0 h-full w-full ${cls}`} style={{ objectPosition: position }} />;
}
