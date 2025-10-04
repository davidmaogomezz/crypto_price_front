import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://18.228.24.78/:path*",
      },
    ];
  },
};

export default nextConfig;
