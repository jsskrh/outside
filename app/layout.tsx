import type { Metadata, Viewport } from "next";
import { Inter, Syne } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], weight: ["400", "600", "700"] });
const syne = Syne({ variable: "--font-syne", subsets: ["latin"], weight: ["700", "800"] });

const description = "Plan which raves you're going to and see where your friends are outside.";

// Share previews need full URLs. Vercel sets this to the site's main address.
const site = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Outside",
  description,
  applicationName: "Outside",
  appleWebApp: { title: "Outside", statusBarStyle: "black" },
  openGraph: { title: "Outside", description, siteName: "Outside", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#0c0c10",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${inter.variable} ${syne.variable}`}>
      <body>{children}</body>
    </html>
  );
}
