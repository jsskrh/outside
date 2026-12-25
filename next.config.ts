import type { NextConfig } from "next";

const toDiscover = (type: "cookie" | "query", key: string) => ({
  source: "/",
  has: [{ type, key }],
  destination: "/discover",
  permanent: false,
});

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      // The artists page used to be called DJs.
      { source: "/admin/djs", destination: "/admin/artists", permanent: true },
      // The main address is the landing page. Signed-in people skip it (the
      // cookie is http or https), and so do older links to the calendar.
      toDiscover("cookie", "authjs.session-token"),
      toDiscover("cookie", "__Secure-authjs.session-token"),
      toDiscover("query", "e"),
      toDiscover("query", "view"),
    ];
  },
};

export default nextConfig;
