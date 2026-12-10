"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { setFollow, setPick, setWent, signInWithGoogle, signOutAction } from "@/app/actions";
import { Avatar, firstName } from "@/components/Avatar";
import { ShareEvent } from "@/components/ShareEvent";
import { SignInNote } from "@/components/SignInNote";
import {
  addDays,
  addMonths,
  formatDay,
  formatShort,
  formatTime,
  formatTimeRange,
  monthKey,
  monthName,
  nightMinutes,
  parseISODate,
  toISODate,
  weekStart,
  weekdayIndex,
  windowStart,
} from "@/lib/dates";
import { instagramHandle, safeUrl } from "@/lib/links";
import {
  EVENT_STATUS_LABEL,
  TYPE_LABEL,
  type Community,
  type DJ,
  type Follow,
  type Friend,
  type Person,
  type Picks,
  type PlannerEvent,
  type Status,
} from "@/lib/types";

/** waiting: suggestions waiting for an admin (0 for everyone else).
 *  follows: communities they follow. */
type Me = Person & { isAdmin: boolean; waiting: number; follows: Follow[] };
type Filter = "all" | "going" | "ticket" | "need" | "friends";
type View = "list" | "grid";
type SignInReason = "save" | "share" | "follow";

const SIGN_IN_COPY: Record<SignInReason, { title: string; body: string }> = {
  save: {
    title: "Sign in to save your picks",
    body: "Mark what you want to go to and what you\u2019ve got tickets for. Your picks are saved to your account, so they\u2019re there on any device.",
  },
  follow: {
    title: "Sign in to follow communities",
    body: "Follow the crews you like and see their events at a glance, with new ones marked as they're added.",
  },
  share: {
    title: "Sign in to share your calendar",
    body: "Get a link to send your friends. When they open it they\u2019ll see what you\u2019re going to, and you can see their plans too.",
  },
};

const NEXT_STATUS: Record<string, Status | null> = { "": "want", want: "ticket", ticket: null };
const STATUS_LABEL: Record<Status, string> = { want: "Want to go", ticket: "Got ticket" };
const DOW = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

// The "i" in the round info button on event cards.
const InfoMark = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
    <circle cx="8" cy="4.2" r="1.3" fill="currentColor" />
    <path d="M8 7.2v5.2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

const SearchMark = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden>
    <circle cx="7" cy="7" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.8" />
    <path d="M10.4 10.4 14 14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Lower case without accents, so "eko" matches "Èkó". */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function Planner({
  events,
  communities,
  djs,
  me,
  initialPicks,
  initialWent,
  friends,
  today,
  initialViewing,
  initialToast,
  initialEvent,
}: {
  events: PlannerEvent[];
  communities: Community[];
  djs: DJ[];
  me: Me | null;
  initialPicks: Picks;
  initialWent: Record<string, boolean>;
  friends: Friend[];
  today: string;
  initialViewing: string | null;
  initialToast: string | null;
  initialEvent: string | null;
}) {
  const router = useRouter();
  const [picks, setPicks] = useState<Picks>(initialPicks);
  const [went, setWentState] = useState<Record<string, boolean>>(initialWent);
  const [filter, setFilter] = useState<Filter>("all");
  const [communityFilter, setCommunityFilter] = useState<string | null>(null); // a community id, or "following"
  const [weekendOnly, setWeekendOnly] = useState(false);
  const [follows, setFollows] = useState<Follow[]>(me?.follows ?? []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<"date" | "community">("date");
  const [view, setView] = useState<View>("grid");
  const [viewingId, setViewingId] = useState<string | null>(initialViewing);
  const [showPast, setShowPast] = useState(false);
  const thisMonth = monthKey(today);
  // Opened from an event page (?e=<id>): show that event's month and details.
  const opening = initialEvent ? events.find((e) => e.id === initialEvent) : undefined;
  const [month, setMonth] = useState(opening ? monthKey(opening.date) : thisMonth);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [askSignIn, setAskSignIn] = useState<SignInReason | null>(null);
  const [detailsId, setDetailsId] = useState<string | null>(opening?.id ?? null);
  const [toast, setToast] = useState<string | null>(initialToast);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const viewing = (viewingId && friends.find((f) => f.id === viewingId)) || null;
  const shown: Picks = viewing ? viewing.picks : picks;

  // Friends' picks come from the server; pick up their changes when you come
  // back to the tab.
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [router]);

  useEffect(() => {
    if (!askSignIn && !detailsId && !searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setAskSignIn(null);
      setDetailsId(null);
      setSearchOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [askSignIn, detailsId, searchOpen]);

  const communityById = useMemo(() => new Map(communities.map((c) => [c.id, c])), [communities]);
  const djById = useMemo(() => new Map(djs.map((d) => [d.id, d])), [djs]);
  const lineupOf = (e: PlannerEvent) => e.lineup.map((id) => djById.get(id)).filter((d): d is DJ => !!d);
  const details = (detailsId && events.find((e) => e.id === detailsId)) || null;

  // Drop ?e=<id> from the address bar once its details are open, so a reload
  // doesn't open them again.
  useEffect(() => {
    if (!initialEvent) return;
    const url = new URL(window.location.href);
    url.searchParams.delete("e");
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [initialEvent]);

  // A message handed over in the URL (e.g. after deleting your account): show
  // it once, then tidy the address bar.
  useEffect(() => {
    if (!initialToast) return;
    toastTimer.current = setTimeout(() => setToast(null), 4000);
    window.history.replaceState(null, "", window.location.pathname);
  }, [initialToast]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const byDate = useMemo(() => {
    const m = new Map<string, PlannerEvent[]>();
    for (const e of events) {
      const list = m.get(e.date) ?? [];
      list.push(e);
      m.set(e.date, list);
    }
    for (const list of m.values()) {
      // Cancelled and postponed last, then festivals, then by start time
      // (late-night sets after evening ones), then in the order added.
      list.sort(
        (a, b) =>
          Number(!!a.status) - Number(!!b.status) ||
          Number(b.type === "fest") - Number(a.type === "fest") ||
          nightMinutes(a.startTime) - nightMinutes(b.startTime) ||
          a.order - b.order,
      );
    }
    return m;
  }, [events]);

  // The calendar can go back to the start of last month (that's as far back
  // as the server loads) and forward to the month of the last event.
  const firstMonth = monthKey(windowStart(today));
  const lastMonth = useMemo(
    () => events.reduce((m, e) => (monthKey(e.date) > m ? monthKey(e.date) : m), thisMonth),
    [events, thisMonth],
  );

  // Whole weeks (Mon to Sun) covering the month on screen.
  const gridDays = useMemo(() => {
    const start = parseISODate(`${month}-01`);
    const next = parseISODate(`${addMonths(month, 1)}-01`);
    const days: string[] = [];
    for (let t = addDays(start, -weekdayIndex(start)); t < next || weekdayIndex(t) !== 0; t = addDays(t, 1)) {
      days.push(toISODate(t));
    }
    return days;
  }, [month]);

  const friendsGoing = useMemo(() => {
    const m: Record<string, { friend: Friend; status: Status }[]> = {};
    for (const f of friends) {
      for (const [eventId, status] of Object.entries(f.picks)) (m[eventId] ??= []).push({ friend: f, status });
    }
    for (const list of Object.values(m)) {
      list.sort((a, b) => Number(b.status === "ticket") - Number(a.status === "ticket"));
    }
    return m;
  }, [friends]);

  // Counts cover what's still to come; past events drop out.
  const stats = useMemo(() => {
    let going = 0, tix = 0, need = 0;
    const days = new Set<string>();
    for (const e of events) {
      if (e.date < today || e.status) continue; // past, cancelled or postponed
      const s = shown[e.id];
      if (!s) continue;
      going++;
      days.add(e.date);
      if (s === "ticket") tix++;
      else need++;
    }
    return { going, tix, need, days: days.size };
  }, [events, shown, today]);

  const upcoming = events.filter((e) => e.date >= today && !e.status).length;

  const followedIds = useMemo(() => new Set(follows.map((f) => f.id)), [follows]);

  // The chosen community (or every followed one), plus any under them.
  const communityScope = useMemo(() => {
    if (!communityFilter) return null;
    const roots = communityFilter === "following" ? [...followedIds] : [communityFilter];
    return new Set([...roots, ...communities.filter((c) => c.parentId && roots.includes(c.parentId)).map((c) => c.id)]);
  }, [communityFilter, communities, followedIds]);

  // "New": upcoming events added in the last two weeks by a community you
  // followed before they were added.
  const newIds = useMemo(() => {
    const cutoff = toISODate(addDays(parseISODate(today), -14));
    const since = new Map(follows.map((f) => [f.id, f.since]));
    const out = new Set<string>();
    for (const e of events) {
      if (e.date < today || e.status || e.added.slice(0, 10) < cutoff) continue;
      if (e.communityIds.some((id) => since.has(id) && e.added > since.get(id)!)) out.add(e.id);
    }
    return out;
  }, [events, follows, today]);

  // Recent nights you picked but haven't said whether you went to (last two
  // weeks, newest first, three at a time).
  const toAsk = useMemo(() => {
    if (!me) return [];
    const from = toISODate(addDays(parseISODate(today), -14));
    return events
      .filter((e) => picks[e.id] && went[e.id] === undefined && e.date < today && e.date >= from && e.status !== "cancelled")
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3);
  }, [me, events, picks, went, today]);

  // Early in a month, point to last month's recap if there's anything in it.
  const prevMonth = addMonths(thisMonth, -1);
  const showRecap =
    !!me && Number(today.slice(8, 10)) <= 10 && events.some((e) => monthKey(e.date) === prevMonth && picks[e.id]);

  // This weekend: Friday to Sunday, the coming one from Monday to Thursday.
  const weekend = useMemo(() => {
    const t = parseISODate(today);
    const dow = weekdayIndex(t); // 0 = Monday
    const fri = addDays(t, 4 - dow); // ahead on Mon–Thu, back to Friday on Sat/Sun
    return { from: toISODate(fri), to: toISODate(addDays(fri, 2)) };
  }, [today]);

  // Communities with something coming up, for the filter menu.
  const upcomingByCommunity = useMemo(() => {
    const n: Record<string, number> = {};
    for (const e of events) if (e.date >= today) for (const id of e.communityIds) n[id] = (n[id] ?? 0) + 1;
    return n;
  }, [events, today]);

  const matches = (e: PlannerEvent) => {
    if (communityScope && !e.communityIds.some((id) => communityScope.has(id))) return false;
    if (weekendOnly && (e.date < weekend.from || e.date > weekend.to)) return false;
    const s = shown[e.id];
    switch (filter) {
      case "going": return !!s;
      case "ticket": return s === "ticket";
      case "need": return s === "want";
      case "friends": return !viewing && !!friendsGoing[e.id]?.length;
      default: return true;
    }
  };

  function flash(msg: string) {
    setToast(msg);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2800);
  }

  function writeLocal(eventId: string, status: Status | null) {
    setPicks((p) => {
      const n = { ...p };
      if (status) n[eventId] = status;
      else delete n[eventId];
      return n;
    });
  }

  /** Tapping a card steps through: not going, want to go, got ticket. */
  function tap(e: PlannerEvent) {
    choose(e, NEXT_STATUS[picks[e.id] ?? ""]);
  }

  function choose(e: PlannerEvent, next: Status | null) {
    if (!me) {
      setDetailsId(null);
      return setAskSignIn("save");
    }
    if (viewing) return flash(`This is ${firstName(viewing.name)}'s calendar. Tap "Me" to change yours.`);
    const prev = picks[e.id] ?? null;
    if (prev === next) return;
    writeLocal(e.id, next);
    setPick(e.id, next)
      .then((r) => {
        if (!r?.ok) {
          writeLocal(e.id, prev);
          flash(r && !r.ok ? r.error : "Couldn't save. Try again.");
        }
      })
      .catch(() => {
        writeLocal(e.id, prev);
        flash("Couldn't save. Check your connection and try again.");
      });
  }

  function toggleFollow(c: Community) {
    if (!me) {
      setDetailsId(null);
      return setAskSignIn("follow");
    }
    const on = !followedIds.has(c.id);
    const before = follows;
    setFollows(on ? [...follows, { id: c.id, since: new Date().toISOString() }] : follows.filter((f) => f.id !== c.id));
    setFollow(c.id, on)
      .then((r) => {
        if (!r?.ok) {
          setFollows(before);
          flash(r && !r.ok ? r.error : "Couldn't save. Try again.");
        } else if (on) flash(`Following ${c.name}`);
      })
      .catch(() => {
        setFollows(before);
        flash("Couldn't save. Check your connection and try again.");
      });
  }

  // Search: name, venue and community names, accents ignored. Upcoming first,
  // then earlier ones.
  const results = useMemo(() => {
    const q = fold(query.trim());
    if (!searchOpen || q.length < 2) return [];
    const hits = events.filter((e) =>
      fold(
        [
          e.name,
          e.venue,
          ...e.communityIds.map((id) => communityById.get(id)?.name ?? ""),
          ...e.lineup.map((id) => djById.get(id)?.name ?? ""),
        ].join(" "),
      ).includes(q),
    );
    const soon = hits.filter((e) => e.date >= today);
    const past = hits.filter((e) => e.date < today).reverse();
    return [...soon, ...past].slice(0, 40);
  }, [query, searchOpen, events, communityById, djById, today]);

  /** After an event: did you go? */
  function answerWent(e: PlannerEvent, value: boolean) {
    const before = went;
    const hadPick = !!picks[e.id];
    setWentState({ ...went, [e.id]: value });
    if (value && !hadPick) writeLocal(e.id, "want");
    setWent(e.id, value)
      .then((r) => {
        if (!r?.ok) {
          setWentState(before);
          if (value && !hadPick) writeLocal(e.id, null);
          flash(r && !r.ok ? r.error : "Couldn't save. Try again.");
        }
      })
      .catch(() => {
        setWentState(before);
        if (value && !hadPick) writeLocal(e.id, null);
        flash("Couldn't save. Check your connection and try again.");
      });
  }

  function toggleWeekend() {
    const on = !weekendOnly;
    setWeekendOnly(on);
    if (on) setMonth(monthKey(weekend.from));
  }

  function switchTo(id: string | null) {
    setViewingId(id);
    if (id && filter === "friends") setFilter("all");
    window.history.replaceState(null, "", id ? `/?view=${id}` : "/");
  }

  const runBy = (e: PlannerEvent) =>
    e.communityIds.map((id) => communityById.get(id)).filter((c): c is Community => !!c);

  /** An event card. "grid" is the compact one in calendar cells: just a type
   *  dot, the name and a status icon. "day" adds the type and who runs it;
   *  "community" (list sorted by community) adds the date and type instead. */
  const card = (e: PlannerEvent, variant: "grid" | "day" | "community" = "day") => {
    const s = shown[e.id];
    const going = viewing ? [] : (friendsGoing[e.id] ?? []);
    const by = runBy(e);
    const hasInfo = !!(
      safeUrl(e.ticketUrl) ||
      safeUrl(e.instagramUrl) ||
      by.length ||
      going.length ||
      e.startTime ||
      e.venue ||
      e.lineup.length
    );
    return (
      <div
        key={e.id}
        className={`ev t-${e.type} ${s ?? ""} ${e.status ? `st-${e.status}` : ""} ${variant === "grid" ? "compact" : ""} ${hasInfo ? "has-info" : ""} ${newIds.has(e.id) ? "isnew" : ""}`}
      >
        <button
          type="button"
          className="evmain"
          onClick={() => tap(e)}
          title={s ? STATUS_LABEL[s] : undefined}
        >
          {variant === "day" && (
            <span className="type">
              {TYPE_LABEL[e.type] ?? e.type}
              {e.startTime && <span className="by"> · {formatTime(e.startTime)}</span>}
              {by.length > 0 && <span className="by"> · {by.map((c) => c.name).join(" × ")}</span>}
            </span>
          )}
          {variant === "community" && (
            <span className="type">
              {formatDay(e.date)}
              {e.startTime && ` · ${formatTime(e.startTime)}`} · {TYPE_LABEL[e.type] ?? e.type}
            </span>
          )}
          <span className="nm">{e.name}</span>
          {newIds.has(e.id) && <span className="evnew">New</span>}
          {e.status && <span className="evst">{EVENT_STATUS_LABEL[e.status]}</span>}
          {/* The card's outline (want to go) or fill (got ticket) shows the
              status; this is for screen readers. */}
          {s && <span className="sr-only">, {STATUS_LABEL[s]}</span>}
          {going.length > 0 && (
            <span className="fr">
              {going.slice(0, 5).map((g) => (
                <Avatar
                  key={g.friend.id}
                  person={g.friend}
                  className={g.status}
                  title={`${g.friend.name}: ${STATUS_LABEL[g.status]}`}
                />
              ))}
              {going.length > 5 && <span className="more">+{going.length - 5}</span>}
            </span>
          )}
        </button>
        {hasInfo && (
          <button
            type="button"
            className="evlink"
            onClick={() => setDetailsId(e.id)}
            title="Tickets, Instagram and who runs it"
            aria-label={`Details for ${e.name}`}
          >
            <InfoMark />
          </button>
        )}
      </div>
    );
  };

  const tomorrow = toISODate(addDays(parseISODate(today), 1));
  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

  // ---------- calendar grid (one month) ----------
  const weeks: string[][] = [];
  for (let i = 0; i < gridDays.length; i += 7) weeks.push(gridDays.slice(i, i + 7));
  const monthHasEvents = events.some((e) => monthKey(e.date) === month);

  // On phones the month is a compact grid of days; tapping a day lists its
  // events underneath. Until you tap, it shows the next day with something on.
  const nextDayWithEvents = (from: string) =>
    gridDays.find((d) => monthKey(d) === month && d >= from && (byDate.get(d) ?? []).some(matches));
  const selectedDay =
    pickedDay && monthKey(pickedDay) === month
      ? pickedDay
      : ((month === thisMonth ? nextDayWithEvents(today) : nextDayWithEvents(`${month}-01`)) ??
        (month === thisMonth ? today : `${month}-01`));
  const selectedEvents = (byDate.get(selectedDay) ?? []).filter(matches);

  const dayLabel = (d: string, isFirstCell: boolean) => {
    const t = parseISODate(d);
    return t.getUTCDate() === 1 || isFirstCell ? `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}` : String(t.getUTCDate());
  };

  const grid = (
    <>
      <div className="monthnav">
        <button
          type="button"
          className="pill icon"
          onClick={() => setMonth(addMonths(month, -1))}
          disabled={month <= firstMonth}
          aria-label="Previous month"
        >
          ‹
        </button>
        <button
          type="button"
          className="pill icon"
          onClick={() => setMonth(addMonths(month, 1))}
          disabled={month >= lastMonth}
          aria-label="Next month"
        >
          ›
        </button>
        <h2>
          {monthName(month)} <span>{month.slice(0, 4)}</span>
        </h2>
        {!monthHasEvents && <span className="mnote">No events yet</span>}
        {month !== thisMonth && (
          <button type="button" className="pill ghost" onClick={() => setMonth(thisMonth)}>
            This month
          </button>
        )}
      </div>
      <div className="tlegend" aria-hidden>
        <span><i className="t-rave" />Rave</span>
        <span><i className="t-party" />Party</span>
        <span><i className="t-fest" />Festival</span>
        <span><i className="t-movie" />Movie</span>
        <span><i className="t-comedy" />Comedy</span>
      </div>
      <table>
        <thead>
          <tr>
            {DOW.map((d) => (
              <th key={d}>{d}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, wi) => (
            <tr key={week[0]}>
              {week.map((d, i) => {
                const list = (byDate.get(d) ?? []).filter(matches);
                const cls = [
                  i > 4 && "we",
                  monthKey(d) !== month && "other",
                  d < today && "past",
                  d === today && "today",
                ]
                  .filter(Boolean)
                  .join(" ");
                return (
                  <td key={d} className={cls}>
                    <div className={`dn ${list.length ? "has" : ""}`}>
                      {dayLabel(d, wi === 0 && i === 0)}
                      {d === today && <small>Today</small>}
                    </div>
                    {list.map((e) => card(e, "grid"))}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mcal" role="group" aria-label={`Days in ${monthName(month)}`}>
        {DOW.map((d) => (
          <span key={d} className="mdow" aria-hidden>
            {d[0]}
          </span>
        ))}
        {gridDays.map((d) => {
          const n = parseISODate(d).getUTCDate();
          if (monthKey(d) !== month) {
            return (
              <span key={d} className="mc other" aria-hidden>
                <span className="num">{n}</span>
              </span>
            );
          }
          const visible = (byDate.get(d) ?? []).filter(matches);
          const marks = visible.map((e) => shown[e.id]);
          const cls = [
            "mc",
            d < today && "past",
            d === today && "today",
            d === selectedDay && "sel",
            marks.includes("ticket") ? "tix" : marks.includes("want") && "want",
          ]
            .filter(Boolean)
            .join(" ");
          return (
            <button
              key={d}
              type="button"
              className={cls}
              onClick={() => setPickedDay(d)}
              aria-pressed={d === selectedDay}
              aria-label={`${formatDay(d)}: ${visible.length ? `${visible.length} ${plural(visible.length, "event", "events")}` : "nothing on"}`}
            >
              <span className="num">{n}</span>
              <span className="dots">
                {visible.slice(0, 4).map((e) => (
                  <i key={e.id} className={`t-${e.type} ${e.status ? "off" : ""}`} />
                ))}
                {visible.length > 4 && <b>+</b>}
              </span>
            </button>
          );
        })}
      </div>
      <div className="mday">
        <h3>
          {formatDay(selectedDay)}
          {selectedDay === today && <small>Today</small>}
          {selectedDay === tomorrow && <small>Tomorrow</small>}
        </h3>
        {selectedEvents.length ? (
          selectedEvents.map((e) => card(e, "day"))
        ) : (
          <p className="empty">Nothing on this day. Tap a day with dots to see what&rsquo;s on.</p>
        )}
      </div>
    </>
  );

  // ---------- list (everything loaded, grouped by month and week) ----------
  const listDays = [...byDate.keys()]
    .sort()
    .map((d) => ({ d, items: (byDate.get(d) ?? []).filter(matches) }))
    .filter((x) => x.items.length);
  const pastDays = listDays.filter((x) => x.d < today).length;
  const visibleDays = showPast ? listDays : listDays.filter((x) => x.d >= today);

  // Sorted by community: each community's upcoming events, A to Z. An event
  // run by two communities shows under both.
  const upcomingMatching = events.filter((e) => e.date >= today && matches(e));
  const communityGroups = communities
    .map((c) => ({ c, items: upcomingMatching.filter((e) => e.communityIds.includes(c.id)) }))
    .filter((g) => g.items.length);
  const unattached = upcomingMatching.filter((e) => !e.communityIds.some((id) => communityById.has(id)));

  const byCommunity = (
    <>
      {communityGroups.map(({ c, items }) => (
        <section key={c.id}>
          <h2 className="mhead">
            {c.name} <span>{items.length}</span>
          </h2>
          <div className="day">{items.map((e) => card(e, "community"))}</div>
        </section>
      ))}
      {unattached.length > 0 && (
        <section>
          <h2 className="mhead">
            Other <span>{unattached.length}</span>
          </h2>
          <div className="day">{unattached.map((e) => card(e, "community"))}</div>
        </section>
      )}
      {!communityGroups.length && !unattached.length && <div className="empty">Nothing matches this filter yet.</div>}
    </>
  );

  const list = (
    <>
      <div className="listbar">
        <span className="lbl">Sort by</span>
        <div className="seg" role="group" aria-label="Sort by">
          <button type="button" className={sortBy === "date" ? "on" : ""} onClick={() => setSortBy("date")}>
            Date
          </button>
          <button type="button" className={sortBy === "community" ? "on" : ""} onClick={() => setSortBy("community")}>
            Community
          </button>
        </div>
        {sortBy === "date" && pastDays > 0 && (
          <button type="button" className="pill ghost" onClick={() => setShowPast((v) => !v)}>
            {showPast ? "Hide earlier days" : `Show ${pastDays} earlier ${pastDays === 1 ? "day" : "days"}`}
          </button>
        )}
      </div>
      {sortBy === "community" && byCommunity}
      {sortBy === "date" && visibleDays.map(({ d, items }, i) => {
        const prev = visibleDays[i - 1]?.d;
        const week = weekStart(d);
        const newMonth = !prev || monthKey(prev) !== monthKey(d);
        const newWeek = newMonth || (prev !== undefined && weekStart(prev) !== week);
        const weekT = parseISODate(week);
        const cls = ["day", weekdayIndex(parseISODate(d)) > 4 && "we", d === today && "today", d < today && "past"]
          .filter(Boolean)
          .join(" ");
        return (
          <div key={d}>
            {newMonth && (
              <h2 className="mhead">
                {monthName(monthKey(d))} <span>{d.slice(0, 4)}</span>
              </h2>
            )}
            {newWeek && (
              <div className="wkhead">
                Week of {formatShort(weekT)} to {formatShort(addDays(weekT, 6))}
              </div>
            )}
            <div className={cls}>
              <h3>
                {formatDay(d)}
                {d === today && <small>Today</small>}
                {d === tomorrow && <small>Tomorrow</small>}
              </h3>
              {items.map((e) => card(e, "day"))}
            </div>
          </div>
        );
      })}
      {sortBy === "date" && !visibleDays.length && (
        <div className="empty">
          {filter !== "all" || communityFilter
            ? "Nothing matches this filter yet."
            : listDays.length
              ? "Nothing coming up yet. Tap above to see earlier days."
              : "No events yet."}
        </div>
      )}
    </>
  );

  const filterBtn = (key: Filter, label: string) => (
    <button type="button" className={`pill ${filter === key ? "on" : ""}`} onClick={() => setFilter(key)}>
      {label}
    </button>
  );

  return (
    <div className={`v-${view}`}>
      <header>
        <div className="top">
          <h1>
            Outside<em>.</em>
          </h1>
          <nav className="who">
            {me ? (
              <>
                {me.isAdmin && (
                  <Link
                    className="pill ghost"
                    href={me.waiting ? "/admin/suggestions" : "/admin"}
                    aria-label={
                      me.waiting
                        ? `Edit events, ${me.waiting} ${plural(me.waiting, "suggestion", "suggestions")} waiting`
                        : "Edit events"
                    }
                  >
                    <span className="long">Edit events</span>
                    <span className="short glyph" aria-hidden>✎</span>
                    {me.waiting > 0 && <i className="dot" aria-hidden />}
                  </Link>
                )}
                <Link className="pill" href="/friends">
                  <Avatar person={me} /> Friends
                </Link>
              </>
            ) : (
              <>
                <button type="button" className="pill" onClick={() => setAskSignIn("share")}>
                  Share
                </button>
                <form action={signInWithGoogle}>
                  <input type="hidden" name="redirectTo" value="/" />
                  <button className="pill pri">
                    <span className="long">Sign in with Google</span>
                    <span className="short">Sign in</span>
                  </button>
                </form>
              </>
            )}
          </nav>
        </div>
        <p className="sub">
          {upcoming ? `${upcoming} ${plural(upcoming, "event", "events")} coming up` : "No events coming up yet"}
          {viewing && (
            <>
              {" · "}Viewing <b>{firstName(viewing.name)}</b>&rsquo;s calendar
            </>
          )}
        </p>
        {!me && (
          <p className="lead">
            Every rave, party and festival coming up. Tap ⓘ for tickets, and sign in to save your plans.
          </p>
        )}
        {me && (
          <div className="stats">
            <div className="stat"><b>{stats.going}</b>{viewing ? "going" : "want to go"}</div>
            <div className="stat tix"><b>{stats.tix}</b>{plural(stats.tix, "ticket", "tickets")}</div>
            <div className="stat need"><b>{stats.need}</b>still to buy</div>
            <div className="stat"><b>{stats.days}</b>{plural(stats.days, "day out", "days out")}</div>
          </div>
        )}
      </header>

      {me && friends.length > 0 && (
        <div className="bar whose" role="group" aria-label="Whose calendar">
          <button type="button" className={`pill ${!viewing ? "on" : ""}`} onClick={() => switchTo(null)}>
            <Avatar person={me} /> Me
          </button>
          {friends.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`pill ${viewing?.id === f.id ? "on" : ""}`}
              onClick={() => switchTo(f.id)}
            >
              <Avatar person={f} /> {firstName(f.name)}
            </button>
          ))}
        </div>
      )}

      <div className="toolbar">
        <div className="toolbar-in">
          <div className="filters" role="group" aria-label="Filter events">
            <button type="button" className="pill searchbtn" onClick={() => setSearchOpen(true)} aria-label="Search events">
              <SearchMark />
            </button>
            <label className={`pill select ${communityFilter ? "on" : ""}`}>
              <select
                value={communityFilter ?? ""}
                onChange={(ev) => setCommunityFilter(ev.target.value || null)}
                aria-label="Community"
              >
                <option value="">All communities</option>
                {follows.length > 0 && <option value="following">Following ({follows.length})</option>}
                {communities
                  .filter((c) => upcomingByCommunity[c.id] || c.id === communityFilter)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <button type="button" className={`pill ${weekendOnly ? "on" : ""}`} onClick={toggleWeekend}>
              This weekend
            </button>
            {me && (
              <>
                {filterBtn("all", "All")}
                {filterBtn("going", "Going")}
                {filterBtn("ticket", "Got tickets")}
                {filterBtn("need", "Still to buy")}
                {friends.length > 0 && !viewing && filterBtn("friends", "Friends going")}
              </>
            )}
          </div>
          <div className="seg" role="group" aria-label="Layout">
            <button type="button" className="vb-list" onClick={() => setView("list")}>List</button>
            <button type="button" className="vb-grid" onClick={() => setView("grid")}>Calendar</button>
          </div>
        </div>
      </div>

      {me && (
        <p className="hint">
          {viewing ? (
            <>{firstName(viewing.name)}&rsquo;s picks. Tap &ldquo;Me&rdquo; for yours.</>
          ) : (
            <>
              Tap an event: <i className="sw want" /> want to go → <i className="sw tix" /> got ticket → clear. ⓘ
              for tickets and info.
              {friends.length === 0 && (
                <>
                  {" "}
                  <Link href="/friends">Share with friends →</Link>
                </>
              )}
            </>
          )}
        </p>
      )}

      {!viewing && toAsk.length > 0 && (
        <section className="wentnote" aria-label="Did you go?">
          <h5>Did you go?</h5>
          {toAsk.map((e) => (
            <div key={e.id} className="wentrow">
              <span className="nm">
                {e.name}
                <small>{formatDay(e.date)}</small>
              </span>
              <button type="button" className="pill pri" onClick={() => answerWent(e, true)}>
                Went
              </button>
              <button type="button" className="pill ghost" onClick={() => answerWent(e, false)}>
                Didn&rsquo;t go
              </button>
            </div>
          ))}
        </section>
      )}

      {showRecap && (
        <p className="newnote">
          <Link href={`/recap?m=${prevMonth}`}>Your {monthName(prevMonth)} recap is ready →</Link>
        </p>
      )}

      {newIds.size > 0 && communityFilter !== "following" && (
        <p className="newnote">
          <span className="evnew">New</span> {newIds.size} {plural(newIds.size, "event", "events")} from communities
          you follow.{" "}
          <button type="button" className="linkish" onClick={() => setCommunityFilter("following")}>
            Show
          </button>
        </p>
      )}

      <div id="grid">{grid}</div>
      <div id="list">{list}</div>

      <p className="suggest">
        Missing something? <Link href="/suggest">Suggest an event →</Link>
      </p>

      <footer className="foot">
        {me && (
          <>
            <span>Signed in as {me.name}</span>
            <form action={signOutAction}>
              <button>Sign out</button>
            </form>
            <span aria-hidden>·</span>
          </>
        )}
        {me && <Link href="/recap">Recap</Link>}
        {me && <Link href="/friends#sync">Calendar sync</Link>}
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </footer>

      {searchOpen && (
        <div className="sheet" onClick={(ev) => ev.target === ev.currentTarget && setSearchOpen(false)}>
          <div className="box details search" role="dialog" aria-modal="true" aria-label="Search events">
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(ev) => setQuery(ev.target.value)}
              onKeyDown={(ev) => ev.key === "Escape" && setSearchOpen(false)}
              placeholder="Search events, artists, crews, venues"
              aria-label="Search events, artists, crews, venues"
            />
            {query.trim().length >= 2 && !results.length && <p className="empty">Nothing found.</p>}
            {results.length > 0 && (
              <ul className="results">
                {results.map((e, i) => {
                  const by = runBy(e).map((c) => c.name).join(" × ");
                  const firstPast = e.date < today && (i === 0 || results[i - 1].date >= today);
                  return (
                    <li key={e.id}>
                      {firstPast && <h5>Earlier</h5>}
                      <button
                        type="button"
                        className={`result t-${e.type} ${e.date < today || e.status ? "faded" : ""}`}
                        onClick={() => {
                          setSearchOpen(false);
                          setMonth(monthKey(e.date));
                          setDetailsId(e.id);
                        }}
                      >
                        <span className="rday">{formatDay(e.date, e.date.slice(0, 4) !== today.slice(0, 4))}</span>
                        <span className="rname">
                          {e.name}
                          {e.status && <em> · {EVENT_STATUS_LABEL[e.status]}</em>}
                          {(by || e.venue) && <small>{[by, e.venue].filter(Boolean).join(" · ")}</small>}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="dfoot">
              <button type="button" className="pill big" onClick={() => setSearchOpen(false)}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {details && (
        <div className="sheet" onClick={(ev) => ev.target === ev.currentTarget && setDetailsId(null)}>
          <div className="box details" role="dialog" aria-modal="true" aria-labelledby="details-title">
            {details.flyer && (
              <a className="dflyer" href={details.flyer.url} target="_blank" rel="noopener noreferrer">
                {/* eslint-disable-next-line @next/next/no-img-element -- served from our own /img route */}
                <img
                  src={details.flyer.url}
                  alt={`Flyer for ${details.name}`}
                  width={details.flyer.width}
                  height={details.flyer.height}
                />
              </a>
            )}
            <p className={`dtype t-${details.type}`}>
              {TYPE_LABEL[details.type]} · {formatDay(details.date, details.date.slice(0, 4) !== today.slice(0, 4))}
            </p>
            <h4 id="details-title">{details.name}</h4>
            {details.status && (
              <p className={`dstatus st-${details.status}`}>
                {details.status === "cancelled"
                  ? "Cancelled. This one isn’t happening."
                  : "Postponed. The new date hasn’t been announced yet."}
              </p>
            )}
            {(details.startTime || details.venue) && (
              <p className="dwhen">
                {formatTimeRange(details.startTime, details.endTime)}
                {details.startTime && details.venue && " · "}
                {details.venue && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(details.venue)}`}
                    {...ext}
                  >
                    {details.venue}
                  </a>
                )}
              </p>
            )}

            {(safeUrl(details.ticketUrl) || safeUrl(details.instagramUrl)) && (
              <div className="links">
                {safeUrl(details.ticketUrl) && (
                  <a className="pill pri big" href={safeUrl(details.ticketUrl)!} {...ext}>
                    Get tickets ↗
                  </a>
                )}
                {safeUrl(details.instagramUrl) && (
                  <a className="pill big" href={safeUrl(details.instagramUrl)!} {...ext}>
                    {instagramHandle(details.instagramUrl) ?? "Instagram"} ↗
                  </a>
                )}
              </div>
            )}

            {lineupOf(details).length > 0 && (
              <section className="dsec">
                <h5>Lineup</h5>
                <p className="lineup">
                  {lineupOf(details).map((d, i) => {
                    const ig = safeUrl(d.instagramUrl);
                    return (
                      <span key={d.id}>
                        {i > 0 && <span className="sep"> · </span>}
                        {ig ? (
                          <a href={ig} {...ext}>
                            {d.name}
                          </a>
                        ) : (
                          d.name
                        )}
                      </span>
                    );
                  })}
                </p>
              </section>
            )}

            {runBy(details).length > 0 && (
              <section className="dsec">
                <h5>Run by</h5>
                <ul className="dlist">
                  {runBy(details).map((c) => {
                    const parent = c.parentId ? communityById.get(c.parentId) : null;
                    const ig = safeUrl(c.instagramUrl);
                    const parentIg = parent ? safeUrl(parent.instagramUrl) : null;
                    return (
                      <li key={c.id}>
                        <span className="nm">
                          {c.name}
                          <small>
                            {parent && (
                              <>
                                Part of{" "}
                                {parentIg ? (
                                  <a href={parentIg} {...ext}>
                                    {parent.name}
                                  </a>
                                ) : (
                                  parent.name
                                )}
                                {" · "}
                              </>
                            )}
                            <button
                              type="button"
                              className="linkish"
                              onClick={() => {
                                setCommunityFilter(c.id);
                                setDetailsId(null);
                              }}
                            >
                              See all their events
                            </button>
                          </small>
                        </span>
                        <span className="acts">
                          {ig && (
                            <a className="pill" href={ig} {...ext}>
                              {instagramHandle(ig) ?? "Instagram"} ↗
                            </a>
                          )}
                          <button
                            type="button"
                            className={`pill ${followedIds.has(c.id) ? "on" : ""}`}
                            onClick={() => toggleFollow(c)}
                            aria-pressed={followedIds.has(c.id)}
                          >
                            {followedIds.has(c.id) ? "Following ✓" : "Follow"}
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {!viewing && (friendsGoing[details.id] ?? []).length > 0 && (
              <section className="dsec">
                <h5>{details.date < today ? "Friends who were going" : "Friends going"}</h5>
                <ul className="dlist">
                  {(friendsGoing[details.id] ?? []).map((g) => (
                    <li key={g.friend.id}>
                      <Avatar person={g.friend} size="lg" />
                      <span className="nm">{g.friend.name}</span>
                      <span className={`st ${g.status}`}>{STATUS_LABEL[g.status]}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <section className="dsec">
              {viewing ? (
                <p className="muted">
                  {firstName(viewing.name)}:{" "}
                  {shown[details.id] ? STATUS_LABEL[shown[details.id]] : "not going"}
                </p>
              ) : (
                <>
                  <h5>{me ? "Your plan" : "Save it to your plans"}</h5>
                  <div className="seg full" role="group" aria-label="Your plan">
                    {([null, "want", "ticket"] as const).map((opt) => (
                      <button
                        key={opt ?? "none"}
                        type="button"
                        className={`${(picks[details.id] ?? null) === opt && me ? "on" : ""} ${opt ?? ""}`}
                        onClick={() => choose(details, opt)}
                        aria-pressed={(picks[details.id] ?? null) === opt}
                      >
                        {opt ? STATUS_LABEL[opt] : "Not going"}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </section>

            {me && !viewing && details.date <= today && details.status !== "cancelled" && (
              <section className="dsec">
                <h5>Did you go?</h5>
                <div className="seg full" role="group" aria-label="Did you go?">
                  <button
                    type="button"
                    className={went[details.id] === true ? "on ticket" : ""}
                    onClick={() => answerWent(details, true)}
                    aria-pressed={went[details.id] === true}
                  >
                    Went
                  </button>
                  <button
                    type="button"
                    className={went[details.id] === false ? "on" : ""}
                    onClick={() => answerWent(details, false)}
                    aria-pressed={went[details.id] === false}
                  >
                    Didn&rsquo;t go
                  </button>
                </div>
              </section>
            )}

            <div className="dfoot">
              <ShareEvent
                eventId={details.id}
                title={details.name}
                text={`${details.name} · ${formatDay(details.date)}`}
                className="pill big"
              />
              <button type="button" className="pill big" onClick={() => setDetailsId(null)}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {askSignIn && (
        <div className="sheet" onClick={(e) => e.target === e.currentTarget && setAskSignIn(null)}>
          <div className="box" role="dialog" aria-modal="true" aria-labelledby="signin-title">
            <h4 id="signin-title">{SIGN_IN_COPY[askSignIn].title}</h4>
            <p>{SIGN_IN_COPY[askSignIn].body}</p>
            <div className="row">
              <button type="button" onClick={() => setAskSignIn(null)}>
                Not now
              </button>
              <form action={signInWithGoogle}>
                <input type="hidden" name="redirectTo" value={askSignIn === "share" ? "/friends" : "/"} />
                <button className="pri">Sign in with Google</button>
              </form>
            </div>
            <p className="fine">
              <SignInNote />
            </p>
          </div>
        </div>
      )}

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
