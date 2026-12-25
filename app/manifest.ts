import type { MetadataRoute } from "next";

// Lets people add Outside to their phone's home screen like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Outside",
    short_name: "Outside",
    description: "Plan which raves you're going to and see where your friends are outside.",
    start_url: "/discover",
    display: "standalone",
    background_color: "#0c0c10",
    theme_color: "#0c0c10",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
