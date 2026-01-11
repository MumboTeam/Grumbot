import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  turbopack: {
    root: __dirname,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:8000/api/:path*",
      },
      {
        source: "/login",
        destination: "http://localhost:8000/api/auth",
      },
      {
        source: "/logout",
        destination: "http://localhost:8000/api/auth/logout",
      },
    ];
  },
};

export default nextConfig;
