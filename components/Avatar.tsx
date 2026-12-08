import type { Person } from "@/lib/types";

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return ((parts[0][0] ?? "") + (parts.length > 1 ? (parts[parts.length - 1][0] ?? "") : "")).toUpperCase();
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] || "your friend";
}

function hue(id: string): number {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 360;
  return h;
}

/** Google photo when there is one, otherwise coloured initials. */
export function Avatar({
  person,
  size = "",
  photo = true,
  className = "",
  title,
}: {
  person: Person;
  size?: "" | "lg" | "xl";
  photo?: boolean;
  className?: string;
  title?: string;
}) {
  const cls = `av ${size} ${className}`.trim();
  if (photo && person.image) {
    return (
      // Google profile photos; next/image would need remote config for little gain.
      // eslint-disable-next-line @next/next/no-img-element
      <img className={cls} src={person.image} alt="" title={title ?? person.name} referrerPolicy="no-referrer" />
    );
  }
  return (
    <span className={cls} style={{ background: `hsl(${hue(person.id)} 75% 72%)` }} title={title ?? person.name}>
      {initials(person.name)}
    </span>
  );
}
