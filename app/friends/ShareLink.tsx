"use client";

import { useState } from "react";

export function ShareLink({ url, name }: { url: string; name: string }) {
  const [copied, setCopied] = useState(false);
  const message = `See which raves ${name} is going to on Outside: ${url}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy your link:", url);
    }
  }

  return (
    <>
      <input
        className="linkbox"
        readOnly
        value={url}
        aria-label="Your share link"
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="actions">
        <button type="button" className="pill pri" onClick={copy}>
          {copied ? "Copied ✓" : "Copy link"}
        </button>
        <a
          className="pill"
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
        >
          Send on WhatsApp
        </a>
      </div>
    </>
  );
}
