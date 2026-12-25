import type { Metadata } from "next";
import Link from "next/link";
import { Glyph } from "@/components/icons";

export const metadata: Metadata = { title: "Not found · Outside" };

export default function NotFound() {
  return (
    <main className="page state">
      <Glyph name="compass" size={40} />
      <h1>This page isn’t here</h1>
      <Link className="pill pri big" href="/discover">
        Back to Discover
      </Link>
    </main>
  );
}
