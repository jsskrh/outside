import { TYPE_LABEL, type EventType } from "@/lib/types";

// The colours of globals.css: ImageResponse can't read CSS variables.
const KIND: Record<EventType, string> = { rave: "#b28cff", party: "#ff8a5c", fest: "#ff4fa3", comedy: "#5b9dff", movie: "#5ee6d0" };

/** The 9:16 picture of an event, for stories and chats. It is served to anyone
 *  with the link, so it never says who is going. */
export function ShareCard({
  name,
  type,
  date,
  time,
  venue,
  flyer,
}: {
  name: string;
  type: EventType;
  date: string;
  time: string;
  venue: string | null;
  flyer: string | null;
}) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", padding: "150px 84px 130px", background: "#0c0c10", color: "#f1f1f4" }}>
      <div style={{ display: "flex", alignSelf: "flex-start", padding: "18px 36px", borderRadius: 60, background: KIND[type], color: "#0c0c10", fontSize: 36, letterSpacing: 3 }}>
        {TYPE_LABEL[type].toUpperCase()}
      </div>
      {flyer && (
        // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- drawn into a PNG, not shown as HTML
        <img src={flyer} width={912} height={900} style={{ marginTop: 42, borderRadius: 48, objectFit: "cover" }} />
      )}
      <div style={{ display: "flex", marginTop: 48, fontSize: 80, lineHeight: 1.15 }}>{name}</div>
      <div style={{ display: "flex", marginTop: 36, fontSize: 46 }}>{[date, time].filter(Boolean).join(" · ")}</div>
      {venue && <div style={{ display: "flex", marginTop: 16, fontSize: 46, color: "#8b8b9a" }}>{venue}</div>}
      <div style={{ display: "flex", marginTop: "auto", fontSize: 68 }}>
        Outside<span style={{ color: "#c6f432" }}>.</span>
      </div>
    </div>
  );
}
