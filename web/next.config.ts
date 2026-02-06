import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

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
      {
        source: "/liveatlas/:path*",
        destination: "http://localhost:8000/liveatlas/:path*",
      },
      {
        source: "/map/survival/:path*",
        destination: "http://173.233.142.94:8080/:path*",
      },
      {
        source: "/map/creative/:path*",
        destination: "http://173.233.142.2:8080/:path*",
      },
    ];
  },
};

const withMDX = createMDX({
  configPath: "source.config.ts",
});

export default withMDX(nextConfig);
