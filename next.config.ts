import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Self-contained server for container hosts with a persistent disk (see docs/deployment.md).
  output: "standalone",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "thumb.wikimedia.org" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
    ],
  },
  async redirects() {
    return [
      // Legacy site URLs preserved for SEO (see docs/deployment.md)
      { source: "/tours-package/:slug", destination: "/tours/:slug", permanent: true },
      { source: "/destination/:slug", destination: "/destinations/:slug", permanent: true },
      { source: "/for-agencies", destination: "/agents", permanent: true },
      { source: "/partner-portal", destination: "/agents", permanent: true },
      { source: "/guides", destination: "/blog", permanent: true },
    ];
  },
};

export default nextConfig;
