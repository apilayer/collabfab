import type { NextConfig } from "next";
import { BASE_PATH } from "./app/lib/basePath";

const nextConfig: NextConfig = {
  // Served under a sub-path in production (NEXT_PUBLIC_BASE_PATH); empty locally. No assetPrefix:
  // basePath already prefixes /_next assets, and assetPrefix is for CDNs.
  basePath: BASE_PATH,
  images: { unoptimized: true },
};

export default nextConfig;