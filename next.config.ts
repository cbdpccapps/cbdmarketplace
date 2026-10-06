import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // vinext checks multipart requests here before dispatching API routes.
  // Allow a 25 MiB video plus form overhead; each upload route enforces its own limit.
  experimental: { serverActions: { bodySizeLimit: "26mb" } },
};

export default nextConfig;
