import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Type errors must always fail the build. Never set `ignoreBuildErrors`.
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
};

export default nextConfig;
