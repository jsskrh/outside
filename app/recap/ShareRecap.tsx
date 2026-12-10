"use client";

import { useState } from "react";

export type ShareData = {
  title: string; // "December"
  label: string; // "DEC 2026"
  nights: number;
  events: number;
  communities: number;
  people: string; // the top community, or a few of them when there's a tie
  topDJ: { name: string; count: number } | null; // only when clearly most-seen
  djs: string[];
  sets: number;
  friends: string[];
};

/** Draws a story-sized (1080×1920) picture of the recap with the page's own
 *  fonts, then opens the share sheet or downloads it. */
async function draw(d: ShareData): Promise<Blob> {
  const display = getComputedStyle(document.querySelector("h1")!).fontFamily;
  const body = getComputedStyle(document.body).fontFamily;
  await Promise.all([
    document.fonts.load(`800 100px ${display}`, "Outside."),
    document.fonts.load(`700 40px ${body}`, "abc"),
    document.fonts.load(`600 40px ${body}`, "abc"),
  ]);
  const W = 1080, H = 1920;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const x = c.getContext("2d")!;
  x.fillStyle = "#0c0c10";
  x.fillRect(0, 0, W, H);
  const glow = (cx: number, cy: number, r: number, color: string) => {
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
  };
  glow(100, 0, 900, "rgba(178,140,255,0.32)");
  glow(1000, 1900, 900, "rgba(255,79,163,0.22)");

  const fit = (text: string, weight: number, max: number, family: string, width: number) => {
    let size = max;
    x.font = `${weight} ${size}px ${family}`;
    while (x.measureText(text).width > width && size > 20) x.font = `${weight} ${(size -= 4)}px ${family}`;
    return size;
  };

  // Brand and period
  x.textBaseline = "alphabetic";
  x.font = `800 56px ${display}`;
  x.fillStyle = "#f1f1f4";
  x.fillText("Outside", 80, 150);
  x.fillStyle = "#c6f432";
  x.fillText(".", 80 + x.measureText("Outside").width, 150);
  x.font = `700 34px ${body}`;
  x.fillStyle = "#f1f1f4";
  x.textAlign = "right";
  x.fillText(d.label, W - 80, 145);
  x.textAlign = "left";

  // Headline
  fit(`MY ${d.title.toUpperCase()}`, 800, 120, display, W - 160);
  x.fillStyle = "#f1f1f4";
  x.fillText(`MY ${d.title.toUpperCase()}`, 80, 400);
  fit("OUTSIDE.", 800, 150, display, W - 160);
  x.fillStyle = "#c6f432";
  x.fillText("OUTSIDE.", 80, 560);

  // Big number
  const n = String(d.nights);
  x.font = `800 420px ${body}`;
  x.fillStyle = "#f1f1f4";
  x.fillText(n, 70, 1000);
  x.font = `800 64px ${display}`;
  x.fillStyle = "#c6f432";
  x.fillText(d.nights === 1 ? "NIGHT OUT" : "NIGHTS OUT", 80, 1090);
  x.font = `600 40px ${body}`;
  x.fillStyle = "#c9c9d3";
  const sub = [`${d.events} ${d.events === 1 ? "event" : "events"}`];
  if (d.communities) sub.push(`${d.communities} ${d.communities === 1 ? "community" : "communities"}`);
  if (d.sets) sub.push(`${d.sets} DJ sets`);
  x.fillText(sub.join(" · "), 80, 1160);

  // Highlights
  let y = 1300;
  const row = (label: string, value: string) => {
    x.font = `700 28px ${body}`;
    x.fillStyle = "#8b8b9a";
    x.fillText(label.toUpperCase(), 80, y);
    fit(value, 700, 54, body, W - 160);
    x.fillStyle = "#f1f1f4";
    x.fillText(value, 80, y + 64);
    y += 150;
  };
  if (d.people) row("Your people", d.people);
  if (d.topDJ) row("On repeat", `${d.topDJ.name} · ${d.topDJ.count} sets`);
  else if (d.djs.length) row("On the decks", d.djs.join(", "));
  if (d.friends.length) row("Went with", d.friends.slice(0, 3).join(", "));

  x.font = `700 30px ${body}`;
  x.fillStyle = "#8b8b9a";
  x.textAlign = "center";
  x.fillText(window.location.host.toUpperCase(), W / 2, H - 80);
  return new Promise((r, reject) => c.toBlob((b) => (b ? r(b) : reject(new Error("no image"))), "image/png"));
}

export function ShareRecap({ data }: { data: ShareData }) {
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const blob = await draw(data);
      const file = new File([blob], `outside-${data.label.replace(/\s+/g, "-").toLowerCase()}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `My ${data.title} outside` }).catch(() => {});
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(file);
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button type="button" className="pill pri big" onClick={share} disabled={busy}>
      {busy ? "Making your image…" : "Share as image"}
    </button>
  );
}
