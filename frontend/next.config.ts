import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // La elección de continente pasó al inicio.
  async redirects() {
    return [{ source: "/leccion", destination: "/", permanent: true }];
  },
};

export default nextConfig;
