"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { Glyph } from "@/components/icons";

function subscribe(change: () => void) {
  window.addEventListener("online", change);
  window.addEventListener("offline", change);
  return () => {
    window.removeEventListener("online", change);
    window.removeEventListener("offline", change);
  };
}

export default function ErrorPage({ retry }: { error: Error; retry: () => void }) {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <main className="page state">
      <Glyph name={online ? "alert" : "offline"} size={40} />
      <h1>{online ? "Something went wrong" : "You’re offline"}</h1>
      <button type="button" className="pill pri big" onClick={() => retry()}>
        Try again
      </button>
      <Link className="pill big" href="/discover">
        Back to Discover
      </Link>
    </main>
  );
}
