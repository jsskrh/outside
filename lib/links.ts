// Link helpers shared by the server and the browser.

// Tracking junk that Instagram, Facebook and Google add to shared links.
const TRACKING = /^(utm_.+|fbclid|gclid|igshid|igsh|mc_cid|mc_eid|_ga)$/i;

/** Cleans up a pasted link: adds https:// if missing, allows only http(s),
 *  and strips tracking parameters. Returns "" for empty input and null if it
 *  isn't a usable link. */
export function normalizeLink(raw: string): string | null {
  let s = raw.trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  let u: URL;
  try {
    u = new URL(s);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return null;
  for (const key of [...u.searchParams.keys()]) if (TRACKING.test(key)) u.searchParams.delete(key);
  const out = u.toString();
  return out.length > 600 ? null : out;
}

export const isInstagram = (url: string) => /^https?:\/\/(www\.)?instagram\.com\//i.test(url);

/** Only http(s) links are ever rendered as links. */
export const safeUrl = (u: string | undefined | null) => (u && /^https?:\/\//i.test(u) ? u : null);

/** "https://www.instagram.com/our.grouptherapy/" → "@our.grouptherapy" */
export function instagramHandle(url: string): string | null {
  const m = /^https?:\/\/(?:www\.)?instagram\.com\/([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i.exec(url);
  return m && !["p", "reel", "reels", "stories", "explore"].includes(m[1].toLowerCase()) ? `@${m[1]}` : null;
}
