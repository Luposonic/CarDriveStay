import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    // Hotel photos from LiteAPI's CDN. Few sizes and a long cache keep us inside Vercel's free image quota.
    remotePatterns: [{ protocol: "https", hostname: "static.cupid.travel", pathname: "/hotels/**" }],
    deviceSizes: [640, 1080, 1920],
    imageSizes: [384],
    minimumCacheTTL: 60 * 60 * 24 * 31,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
