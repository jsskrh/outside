"use client";

import { useState } from "react";

/** Buttons to subscribe to your private calendar feed. */
export function CalendarSync({ feedUrl }: { feedUrl: string }) {
  const [copied, setCopied] = useState(false);
  const webcal = feedUrl.replace(/^https?:\/\//, "webcal://");
  const google = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy your calendar link:", feedUrl);
    }
  }

  return (
    <div className="actions">
      <a className="pill pri" href={webcal}>
        Add to Apple Calendar
      </a>
      <a className="pill" href={google} target="_blank" rel="noopener noreferrer">
        Add to Google Calendar ↗
      </a>
      <button type="button" className="pill ghost" onClick={copy}>
        {copied ? "Copied ✓" : "Copy link"}
      </button>
    </div>
  );
}
