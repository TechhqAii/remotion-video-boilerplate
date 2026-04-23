import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Remotion renderer runs server-side only
  serverExternalPackages: ["@remotion/renderer", "@remotion/bundler"],
  webpack: (config, { isServer }) => {
    if (isServer) {
      // Prevent bundling native modules used by Remotion renderer
      config.externals = [...(config.externals || []), "@remotion/renderer", "@remotion/bundler"];
    }
    return config;
  },
};

export default nextConfig;
