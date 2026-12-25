import type { ReactNode } from "react";
import type { EventType } from "@/lib/types";

function Icon({ size = 20, width = 2, children }: { size?: number; width?: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

const PATHS = {
  search: <><circle cx="11" cy="11" r="7" /><path d="M21 21l-4.3-4.3" /></>,
  list: <path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" />,
  calendar: <><rect x="3.5" y="5" width="17" height="15" rx="3" /><path d="M3.5 10h17M8 3v4M16 3v4" /></>,
  prev: <path d="M15 5l-7 7 7 7" />,
  next: <path d="M9 5l7 7-7 7" />,
  star: <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />,
  ticket: <path d="M3 8a2 2 0 012-2h14a2 2 0 012 2 4 4 0 000 8 2 2 0 01-2 2H5a2 2 0 01-2-2 4 4 0 000-8zM14 6v12" />,
  compass: <><circle cx="12" cy="12" r="10" /><path d="M16 8l-2 6-6 2 2-6z" /></>,
  friends: <><circle cx="9" cy="8" r="3.5" /><path d="M2 20c0-3.5 3.2-5.5 7-5.5s7 2 7 5.5" /><circle cx="17" cy="9" r="2.5" /><path d="M18 14.5c2.5.4 4 2 4 4.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  recap: <path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4z" />,
  pin: <path d="M12 21s7-6 7-11a7 7 0 10-14 0c0 5 7 11 7 11zM12 12a2 2 0 100-4 2 2 0 000 4" />,
  offline: <path d="M3 3l18 18M8.5 16.5a5 5 0 017 0M5 13a10 10 0 015-2.7M19 13a10 10 0 00-2-1.5M12 20h.01" />,
  alert: <path d="M12 9v4M12 17h.01M10.3 4.3l-8 14A2 2 0 004 21h16a2 2 0 001.7-2.7l-8-14a2 2 0 00-3.4 0z" />,
} satisfies Record<string, ReactNode>;

export function Glyph({ name, size, width }: { name: keyof typeof PATHS; size?: number; width?: number }) {
  return <Icon size={size} width={width}>{PATHS[name]}</Icon>;
}

const TYPE_PATHS: Record<EventType, ReactNode> = {
  rave: <path d="M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4" />,
  party: <path d="M5 4h14l-7 8zM12 12v8M8 20h8" />,
  fest: <path d="M2 20L12 4l10 16zM12 20v-6" />,
  comedy: <path d="M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5 11a7 7 0 0014 0M12 18v3" />,
  movie: <path d="M3 8h18v12H3zM3 8l3-4h4L7 8M11 8l3-4h4l-3 4" />,
};

export function TypeIcon({ type, size = 16 }: { type: EventType; size?: number }) {
  return <Icon size={size} width={2.2}>{TYPE_PATHS[type]}</Icon>;
}
