import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    // The artists page used to be called DJs.
    return [{ source: "/admin/djs", destination: "/admin/artists", permanent: true }];
  },
};

export default nextConfig;
