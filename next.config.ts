import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Media uploads go through a Server Action: 60MB video cap + form overhead.
  experimental: { serverActions: { bodySizeLimit: "70mb" } },
  poweredByHeader: false,
  // Clickjacking and MIME-sniffing protection for every route; no CSP here (GSAP/Lenis inline styles).
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
