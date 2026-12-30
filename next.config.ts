import type { NextConfig } from "next";

// `NEXT_EXPORT=1` produces a fully static build in ./out (used for static hosting).
const isStaticExport = process.env.NEXT_EXPORT === "1";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  ...(isStaticExport
    ? {
        output: "export" as const,
        images: { unoptimized: true },
        assetPrefix: "./",
      }
    : {}),
};

export default nextConfig;
