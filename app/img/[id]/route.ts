import { connection } from "next/server";
import { collections } from "@/lib/mongo";
import { toObjectId } from "@/lib/session";

/** Serves an uploaded image (/img/<id>.jpg). Images never change once stored,
 *  so browsers and Vercel's CDN can keep them for a year. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await connection();
  const id = toObjectId((await params).id.replace(/\.(jpe?g|png|webp)$/i, ""));
  const { images } = await collections();
  const img = id ? await images.findOne({ _id: id }) : null;
  if (!img) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(img.data.buffer), {
    headers: {
      "Content-Type": img.contentType,
      "Content-Length": String(img.bytes),
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
