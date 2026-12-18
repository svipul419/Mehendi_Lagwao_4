import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Media uploads go through a Server Action: 60MB video cap + form overhead.
  experimental: { serverActions: { bodySizeLimit: "70mb" } },
  poweredByHeader: false,
};

export default nextConfig;
