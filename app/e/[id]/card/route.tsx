import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { ShareCard } from "@/components/ShareCard";
import { getEventDetails } from "@/lib/data";
import { formatDay, formatTimeRange, todayISO } from "@/lib/dates";
import { collections } from "@/lib/mongo";
import { toObjectId } from "@/lib/session";

/** The stored flyer, inlined: ImageResponse won't fetch from local addresses.
 *  It reads only JPEG and PNG, so other formats leave the card without one. */
async function dataUrl(url: string) {
  const id = toObjectId(url.replace(/^\/img\/|\.jpg$/g, ""));
  const img = id && (await (await collections()).images.findOne({ _id: id }));
  if (!img || !/^image\/(jpeg|png)$/.test(img.contentType)) return null;
  return `data:${img.contentType};base64,${Buffer.from(img.data.buffer).toString("base64")}`;
}

export async function GET(_request: Request, { params }: RouteContext<"/e/[id]/card">) {
  await connection();
  const e = await getEventDetails((await params).id);
  if (!e) return new Response("Not found", { status: 404 });
  const flyer = e.flyer && (await dataUrl(e.flyer.url));
  return new ImageResponse(
    (
      <ShareCard
        name={e.name}
        type={e.type}
        date={formatDay(e.date, e.date.slice(0, 4) !== todayISO().slice(0, 4))}
        time={formatTimeRange(e.startTime, e.endTime)}
        venue={e.venue}
        flyer={flyer}
      />
    ),
    { width: 1080, height: 1920 },
  );
}
