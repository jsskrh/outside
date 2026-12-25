"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { setFollow, setPick, setWent, signInWithGoogle, signOutAction } from "@/app/actions";
import { AppNav } from "@/components/AppNav";
import { Avatar, firstName } from "@/components/Avatar";
import { EventCard } from "@/components/EventCard";
import { Glyph, TypeIcon } from "@/components/icons";
import { ShareEvent } from "@/components/ShareEvent";
import { Lineup } from "@/components/Lineup";
import { SignInNote } from "@/components/SignInNote";
import {
  addDays,
  addMonths,
  formatDay,
  formatMonth,
  formatTimeRange,
  monthKey,
  monthName,
  nightMinutes,
  parseISODate,
  toISODate,
  weekdayIndex,
  windowStart,
} from "@/lib/dates";
import { instagramHandle, safeUrl } from "@/lib/links";
import {
  EVENT_STATUS_LABEL,
  EVENT_TYPES,
  TYPE_LABEL,
  actSearchNames,
  toActs,
  type Community,
  type DJ,
  type EventType,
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
type View = "list" | "grid"; // grid is the calendar
type SignInReason = "start" | "save" | "share" | "follow";

const SIGN_IN_COPY: Record<SignInReason, { title: string; body: string }> = {
  start: {
    title: "Sign in to Outside",
    body: "New here? Signing in with Google creates your account, free.",
  },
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

const STATUS_LABEL: Record<Status, string> = { want: "Want to go", ticket: "Got ticket" };
const DOW = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

const ext = { target: "_blank", rel: "noopener noreferrer" } as const;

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
  initialType,
  initialSignIn,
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
  initialType: EventType | null;
  initialSignIn: boolean;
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
  const [typeFilter, setTypeFilter] = useState<EventType | null>(initialType);
  const [view, setView] = useState<View>("list");
  const [viewingId, setViewingId] = useState<string | null>(initialViewing);
  const thisMonth = monthKey(today);
  // Opened from an event page (?e=<id>): show that event's month and details.
  const opening = initialEvent ? events.find((e) => e.id === initialEvent) : undefined;
  const [month, setMonth] = useState(opening ? monthKey(opening.date) : thisMonth);
  const [pickedDay, setPickedDay] = useState<string | null>(opening?.date ?? null);
  const [askSignIn, setAskSignIn] = useState<SignInReason | null>(initialSignIn ? "start" : null);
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
  const lineupOf = (e: PlannerEvent) => toActs(e.lineup, djById);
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
    if (typeFilter && e.type !== typeFilter) return false;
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
          ...toActs(e.lineup, djById).flatMap(actSearchNames),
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
    if (on) {
      setMonth(monthKey(weekend.from));
      setPickedDay(weekend.from < today ? today : weekend.from);
    }
  }

  function switchTo(id: string | null) {
    setViewingId(id);
    if (id && filter === "friends") setFilter("all");
    window.history.replaceState(null, "", id ? `/discover?view=${id}` : "/discover");
  }

  const runBy = (e: PlannerEvent) =>
    e.communityIds.map((id) => communityById.get(id)).filter((c): c is Community => !!c);

  const byName = (e: PlannerEvent) => runBy(e).map((c) => c.name).join(" × ");

  const card = (e: PlannerEvent) => (
    <EventCard
      key={e.id}
      event={e}
      status={shown[e.id]}
      isNew={newIds.has(e.id)}
      by={byName(e)}
      going={viewing ? [] : (friendsGoing[e.id] ?? [])}
      onOpen={() => setDetailsId(e.id)}
      // A ticket is changed in the details, so one tap can't lose it.
      onStar={() => (shown[e.id] === "ticket" ? setDetailsId(e.id) : choose(e, shown[e.id] ? null : "want"))}
    />
  );

  const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);
  const eventCount = (n: number) => `${n} ${plural(n, "event", "events")}`;
  const tomorrow = toISODate(addDays(parseISODate(today), 1));
  const matching = (d: string) => (byDate.get(d) ?? []).filter(matches);
  const dots = (list: PlannerEvent[]) => (
    <span className="dots">
      {list.slice(0, 3).map((e) => (
        <i key={e.id} className={`t-${e.type}`} />
      ))}
      {list.length > 3 && <b>+</b>}
    </span>
  );

  // The day strip runs from today to the last event.
  const strip: string[] = [];
  const lastDate = events.reduce((m, e) => (e.date > m ? e.date : m), toISODate(addDays(parseISODate(today), 13)));
  for (let t = parseISODate(today); toISODate(t) <= lastDate; t = addDays(t, 1)) strip.push(toISODate(t));

  // In the calendar, show the picked day; until then, the next day with
  // something on.
  const inMonth = (d: string) => monthKey(d) === month;
  const selectedDay =
    view === "list"
      ? pickedDay && pickedDay >= today
        ? pickedDay
        : today
      : pickedDay && inMonth(pickedDay)
        ? pickedDay
        : (gridDays.find((d) => inMonth(d) && (month !== thisMonth || d >= today) && matching(d).length > 0) ??
          (month === thisMonth ? today : `${month}-01`));
  const selected = matching(selectedDay);
  const filtered = filter !== "all" || !!typeFilter || !!communityFilter || weekendOnly;

  function clearFilters() {
    setFilter("all");
    setTypeFilter(null);
    setCommunityFilter(null);
    setWeekendOnly(false);
  }

  function goToMonth(m: string) {
    setMonth(m);
    setPickedDay(null);
  }

  const dayEvents = selected.length ? (
    <div className="cards">{selected.map(card)}</div>
  ) : (
    <div className="empty">
      <Glyph name="calendar" size={22} />
      <p>Nothing on</p>
      {filtered && (
        <button type="button" className="pill" onClick={clearFilters}>
          Clear filters
        </button>
      )}
    </div>
  );

  const chip = (on: boolean, onClick: () => void, label: ReactNode) => (
    <button type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>
      {label}
    </button>
  );
  const statusChip = (value: Filter, label: string, count?: number) =>
    chip(filter === value, () => setFilter(filter === value ? "all" : value), count ? `${label} ${count}` : label);

  return (
    <>
      <AppNav current="discover" />
      <main className="page discover">
        <div className="feed">
          <header className="apphead">
            <Link className="brand" href="/discover">
              Outside<em>.</em>
            </Link>
            <div className="who">
              {me?.isAdmin && (
                <Link
                  className="pill ghost"
                  href={me.waiting ? "/admin/suggestions" : "/admin"}
                  aria-label={
                    me.waiting
                      ? `Admin, ${me.waiting} ${plural(me.waiting, "suggestion", "suggestions")} waiting`
                      : "Admin"
                  }
                >
                  Admin
                  {me.waiting > 0 && <i className="dot" aria-hidden />}
                </Link>
              )}
              <button type="button" className="iconbtn" onClick={() => setSearchOpen(true)} aria-label="Search events">
                <Glyph name="search" />
              </button>
              {me ? (
                <Link className="iconbtn" href="/friends" aria-label="Your account">
                  <Avatar person={me} className="lg" />
                </Link>
              ) : (
                <>
                  <button type="button" className="pill" onClick={() => setAskSignIn("share")}>
                    Share
                  </button>
                  <form action={signInWithGoogle}>
                    <input type="hidden" name="redirectTo" value="/discover" />
                    <button className="pill pri">Sign in</button>
                  </form>
                </>
              )}
            </div>
          </header>

          {me && friends.length > 0 && (
            <div className="scroller whose" role="group" aria-label="Whose calendar">
              <button type="button" className={`chip ${!viewing ? "on" : ""}`} onClick={() => switchTo(null)}>
                <Avatar person={me} /> Me
              </button>
              {friends.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`chip ${viewing?.id === f.id ? "on" : ""}`}
                  onClick={() => switchTo(f.id)}
                >
                  <Avatar person={f} /> {firstName(f.name)}
                </button>
              ))}
            </div>
          )}

          <div className="viewrow">
            <p className="eyebrow">
              {viewing && `${firstName(viewing.name)} · `}
              {view === "list"
                ? `${formatDay(selectedDay)} · ${selected.length ? eventCount(selected.length) : "Nothing listed"}`
                : `${month.slice(0, 4)} · ${eventCount(events.filter((e) => inMonth(e.date) && matches(e)).length)}`}
            </p>
            {view === "grid" && month !== thisMonth && (
              <button type="button" className="pill" onClick={() => goToMonth(thisMonth)}>
                Today
              </button>
            )}
            <div className="viewtoggle" role="group" aria-label="View">
              <button type="button" aria-pressed={view === "list"} aria-label="List view" onClick={() => setView("list")}>
                <Glyph name="list" width={2.2} />
              </button>
              <button type="button" aria-pressed={view === "grid"} aria-label="Calendar view" onClick={() => setView("grid")}>
                <Glyph name="calendar" width={2.2} />
              </button>
            </div>
          </div>

          <div className="titlerow">
            <h1>
              {view === "grid"
                ? monthName(month)
                : selectedDay === today
                  ? "Today"
                  : selectedDay === tomorrow
                    ? "Tomorrow"
                    : formatDay(selectedDay)}
            </h1>
            {view === "grid" && (
              <>
                <button
                  type="button"
                  className="iconbtn"
                  disabled={month <= firstMonth}
                  onClick={() => goToMonth(addMonths(month, -1))}
                  aria-label="Previous month"
                >
                  <Glyph name="prev" width={2.4} />
                </button>
                <button
                  type="button"
                  className="iconbtn"
                  disabled={month >= lastMonth}
                  onClick={() => goToMonth(addMonths(month, 1))}
                  aria-label="Next month"
                >
                  <Glyph name="next" width={2.4} />
                </button>
              </>
            )}
          </div>

          {view === "list" && (
            <div className="scroller daystrip" role="group" aria-label="Days">
              {strip.map((d) => {
                const list = matching(d);
                return (
                  <button
                    key={d}
                    type="button"
                    className={`dpick ${d === selectedDay ? "on" : ""}`}
                    aria-pressed={d === selectedDay}
                    aria-label={`${formatDay(d)}, ${eventCount(list.length)}`}
                    onClick={() => setPickedDay(d)}
                  >
                    <span className="wd">{DOW[weekdayIndex(parseISODate(d))]}</span>
                    <span className="num">{parseISODate(d).getUTCDate()}</span>
                    {dots(list)}
                  </button>
                );
              })}
            </div>
          )}

          <div className="scroller chiprow" role="group" aria-label="Filter events">
            {me && friends.length > 0 && !viewing && statusChip("friends", "Friends going")}
            {chip(!filtered, clearFilters, "All")}
            {EVENT_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                className={`chip icon t-${t} ${typeFilter === t ? "on" : ""}`}
                aria-pressed={typeFilter === t}
                aria-label={TYPE_LABEL[t]}
                title={TYPE_LABEL[t]}
                onClick={() => setTypeFilter(typeFilter === t ? null : t)}
              >
                <TypeIcon type={t} size={18} />
              </button>
            ))}
            {chip(weekendOnly, toggleWeekend, "This weekend")}
            {me && (
              <>
                {statusChip("going", "Going", stats.going)}
                {statusChip("ticket", "Tickets", stats.tix)}
                {statusChip("need", "To buy", stats.need)}
              </>
            )}
            <label className={`chip select ${communityFilter ? "on" : ""}`}>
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
          </div>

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
              you follow{" "}
              <button type="button" className="linkish" onClick={() => setCommunityFilter("following")}>
                Show
              </button>
            </p>
          )}

          {view === "grid" && (
            <>
              <div className="mgrid" role="group" aria-label={`Days in ${formatMonth(month)}`}>
                {DOW.map((d) => (
                  <span key={d} className="mdow" aria-hidden>
                    {d[0]}
                  </span>
                ))}
                {gridDays.map((d) => {
                  const day = parseISODate(d).getUTCDate();
                  if (!inMonth(d)) {
                    return (
                      <span key={d} className="mc other" aria-hidden>
                        {day}
                      </span>
                    );
                  }
                  const list = matching(d);
                  const cls = [
                    "mc",
                    d < today && "past",
                    d === today && "today",
                    d === selectedDay && "sel",
                    list.some((e) => shown[e.id]) && "saved",
                  ];
                  return (
                    <button
                      key={d}
                      type="button"
                      className={cls.filter(Boolean).join(" ")}
                      aria-pressed={d === selectedDay}
                      aria-label={`${formatDay(d)}, ${list.length ? eventCount(list.length) : "nothing on"}`}
                      onClick={() => setPickedDay(d)}
                    >
                      <span>{day}</span>
                      {dots(list)}
                    </button>
                  );
                })}
              </div>
              <div className="daytitle">
                <h2>{formatDay(selectedDay)}</h2>
                {selected.length > 0 && <span>{eventCount(selected.length)}</span>}
              </div>
            </>
          )}

          {dayEvents}

          <p className="suggest">
            Missing an event? <Link href="/suggest">Suggest it →</Link>
          </p>

          <footer className="foot">
            {me && (
              <>
                <form action={signOutAction}>
                  <button>Sign out</button>
                </form>
                <Link href="/friends#sync">Calendar sync</Link>
              </>
            )}
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </footer>
        </div>

        <aside className="rail">
          <button type="button" className="railsearch" onClick={() => setSearchOpen(true)}>
            <Glyph name="search" size={18} /> Search
          </button>
          {me && (
            <div className="stats">
              <div className="stat"><b>{stats.going}</b>{viewing ? "going" : "want to go"}</div>
              <div className="stat tix"><b>{stats.tix}</b>{plural(stats.tix, "ticket", "tickets")}</div>
              <div className="stat need"><b>{stats.need}</b>still to buy</div>
              <div className="stat"><b>{stats.days}</b>{plural(stats.days, "day out", "days out")}</div>
            </div>
          )}
          {me && friends.length === 0 && (
            <Link className="railcard" href="/friends">
              Share with friends →
            </Link>
          )}
        </aside>
      </main>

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

            <Lineup artists={lineupOf(details)} />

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
                <input type="hidden" name="redirectTo" value={askSignIn === "share" ? "/friends" : "/discover"} />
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
    </>
  );
}
