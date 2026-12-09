"use client";

import { useState } from "react";

/** Shares an event's page: the phone's share sheet where there is one (so
 *  WhatsApp, Instagram etc.), otherwise copies the link. */
export function ShareEvent({
  eventId,
  title,
  text,
  className = "pill",
}: {
  eventId: string;
  title: string;
  text: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = `${window.location.origin}/e/${eventId}`;
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return; // they closed the share sheet
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link:", url);
    }
  }

  return (
    <button type="button" className={className} onClick={share}>
      {copied ? "Link copied ✓" : "Share"}
    </button>
  );
}
