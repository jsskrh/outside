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

/** Shares the event's picture card, or downloads it where files can't be
 *  shared. */
export function ShareCardButton({ eventId, className = "pill" }: { eventId: string; className?: string }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");

  async function share() {
    setState("busy");
    try {
      const res = await fetch(`/e/${eventId}/card`);
      if (!res.ok) throw new Error(`card ${res.status}`);
      const file = new File([await res.blob()], "outside-event.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file] });
      } else {
        const link = document.createElement("a");
        link.href = URL.createObjectURL(file);
        link.download = file.name;
        link.click();
        URL.revokeObjectURL(link.href);
      }
      setState("idle");
    } catch (e) {
      // Closing the share sheet isn't a failure.
      setState((e as Error).name === "AbortError" ? "idle" : "failed");
    }
  }

  return (
    <button type="button" className={className} onClick={share} disabled={state === "busy"}>
      {state === "busy" ? "Making card…" : state === "failed" ? "Try card again" : "Share card"}
    </button>
  );
}
