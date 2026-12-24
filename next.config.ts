import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone", // needed by the Dockerfile for Cloud Run
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
