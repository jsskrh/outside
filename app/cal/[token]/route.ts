import { connection } from "next/server";
import { firstName } from "@/components/Avatar";
import { getCalendarFeed } from "@/lib/data";
import { buildCalendar } from "@/lib/ics";

/** A person's picks as a calendar feed, for Apple, Google or Outlook Calendar
 *  to subscribe to. The link is private: /cal/<token>.ics */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  await connection();
  const token = (await params).token.replace(/\.ics$/i, "");
  const feed = /^[A-Za-z0-9_-]{16,64}$/.test(token) ? await getCalendarFeed(token) : null;
  if (!feed) {
    return new Response("This calendar link doesn't work anymore.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const site = new URL("/discover", request.url).toString();
  const body = buildCalendar({ name: `Outside · ${firstName(feed.name)}`, siteUrl: site, items: feed.items });
  return new Response(body, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": 'inline; filename="outside.ics"',
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
