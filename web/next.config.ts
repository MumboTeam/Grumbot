import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

const nextConfig: NextConfig = {
  turbopack: {
    root: import.meta.dirname,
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
        destination: "http://98.142.0.230:8080/:path*",
      },
      {
        source: "/map/creative/:path*",
        destination: "http://172.240.53.201:8080/:path*",
      },
      {
        source: "/uploads/:path*",
        destination: "http://localhost:8000/uploads/:path*",
      },
      {
        source: "/link/:code*",
        destination: "http://localhost:8000/link/:code*",
      },
    ];
  },
};

const withMDX = createMDX({
  configPath: "source.config.ts",
});

export default withMDX(nextConfig);
