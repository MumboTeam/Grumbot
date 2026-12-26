import type { NextConfig } from "next";
import { createMDX } from "fumadocs-mdx/next";

const API_URL = process.env.API_URL || "http://localhost:8000";

const nextConfig: NextConfig = {
  turbopack: {
    root: import.meta.dirname,
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_URL}/api/:path*`,
      },
      {
        source: "/login",
        destination: `${API_URL}/api/auth`,
      },
      {
        source: "/logout",
        destination: `${API_URL}/api/auth/logout`,
      },
      {
        source: "/uploads/:path*",
        destination: `${API_URL}/uploads/:path*`,
      },
      {
        source: "/link/:code*",
        destination: `${API_URL}/link/:code*`,
      },
    ];
  },
};

const withMDX = createMDX({
  configPath: "source.config.ts",
});

export default withMDX(nextConfig);
