"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { setPick, signInWithGoogle, signOutAction } from "@/app/actions";
import { Avatar, firstName } from "@/components/Avatar";
import { SignInNote } from "@/components/SignInNote";
import {
  addDays,
  addMonths,
  formatDay,
  formatShort,
  monthKey,
  monthName,
  parseISODate,
  toISODate,
  weekStart,
  weekdayIndex,
  windowStart,
} from "@/lib/dates";
import { TYPE_LABEL, type Friend, type Person, type Picks, type PlannerEvent, type Status } from "@/lib/types";

type Me = Person & { isAdmin: boolean };
type Filter = "all" | "going" | "ticket" | "need" | "friends";
type View = "list" | "grid";
type SignInReason = "save" | "share";

const SIGN_IN_COPY: Record<SignInReason, { title: string; body: string }> = {
  save: {
    title: "Sign in to save your picks",
    body: "Mark what you want to go to and what you\u2019ve got tickets for. Your picks are saved to your account, so they\u2019re there on any device.",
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

const safeUrl = (u: string) => (/^https?:\/\//i.test(u) ? u : null);

export default function Planner({
  events,
  me,
  initialPicks,
  friends,
  today,
  initialViewing,
  initialToast,
}: {
  events: PlannerEvent[];
  me: Me | null;
  initialPicks: Picks;
  friends: Friend[];
  today: string;
  initialViewing: string | null;
  initialToast: string | null;
}) {
  const router = useRouter();
  const [picks, setPicks] = useState<Picks>(initialPicks);
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setView] = useState<View>("grid");
  const [viewingId, setViewingId] = useState<string | null>(initialViewing);
  const [showPast, setShowPast] = useState(false);
  const thisMonth = monthKey(today);
  const [month, setMonth] = useState(thisMonth);
  const [pickedDay, setPickedDay] = useState<string | null>(null);
  const [askSignIn, setAskSignIn] = useState<SignInReason | null>(null);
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
    if (!askSignIn) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setAskSignIn(null);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [askSignIn]);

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
      list.sort((a, b) => Number(b.type === "fest") - Number(a.type === "fest") || a.order - b.order);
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
      if (e.date < today) continue;
      const s = shown[e.id];
      if (!s) continue;
      going++;
      days.add(e.date);
      if (s === "ticket") tix++;
      else need++;
    }
    return { going, tix, need, days: days.size };
  }, [events, shown, today]);

  const upcoming = events.filter((e) => e.date >= today).length;

  const matches = (e: PlannerEvent) => {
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

  function tap(e: PlannerEvent) {
    if (!me) return setAskSignIn("save");
    if (viewing) return flash(`This is ${firstName(viewing.name)}'s calendar. Tap "Me" to change yours.`);
    const prev = picks[e.id] ?? null;
    const next = NEXT_STATUS[prev ?? ""];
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

  function switchTo(id: string | null) {
    setViewingId(id);
    if (id && filter === "friends") setFilter("all");
    window.history.replaceState(null, "", id ? `/?view=${id}` : "/");
  }

  const card = (e: PlannerEvent) => {
    const s = shown[e.id];
    const url = safeUrl(e.url);
    const going = viewing ? [] : (friendsGoing[e.id] ?? []);
    return (
      <div key={e.id} className={`ev t-${e.type} ${s ?? ""} ${matches(e) ? "" : "dim"} ${url ? "has-link" : ""}`}>
        <button type="button" className="evmain" onClick={() => tap(e)}>
          <span className="type">{TYPE_LABEL[e.type] ?? e.type}</span>
          {e.name}
          {s && (
            <span className="tag">
              {s === "ticket" ? "🎟 " : "♥ "}
              {STATUS_LABEL[s]}
            </span>
          )}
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
        {url && (
          <a
            className="evlink"
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            title="Tickets and info"
            aria-label={`Tickets and info for ${e.name}`}
          >
            ↗
          </a>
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
  const nextDayWithEvents = (from: string) => gridDays.find((d) => monthKey(d) === month && d >= from && byDate.has(d));
  const selectedDay =
    pickedDay && monthKey(pickedDay) === month
      ? pickedDay
      : ((month === thisMonth ? nextDayWithEvents(today) : nextDayWithEvents(`${month}-01`)) ??
        (month === thisMonth ? today : `${month}-01`));
  const selectedEvents = byDate.get(selectedDay) ?? [];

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
                const list = byDate.get(d) ?? [];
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
                    {list.map(card)}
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
          const list = byDate.get(d) ?? [];
          const marks = list.map((e) => shown[e.id]);
          const visible = list.filter(matches);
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
              aria-label={`${formatDay(d)}: ${list.length ? `${list.length} ${plural(list.length, "event", "events")}` : "nothing on"}`}
            >
              <span className="num">{n}</span>
              <span className="dots">
                {visible.slice(0, 4).map((e) => (
                  <i key={e.id} className={`t-${e.type}`} />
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
          selectedEvents.map(card)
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

  const list = (
    <>
      {pastDays > 0 && (
        <div className="morepast">
          <button type="button" className="pill ghost" onClick={() => setShowPast((v) => !v)}>
            {showPast ? "Hide earlier days" : `Show ${pastDays} earlier ${pastDays === 1 ? "day" : "days"}`}
          </button>
        </div>
      )}
      {visibleDays.map(({ d, items }, i) => {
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
              {items.map(card)}
            </div>
          </div>
        );
      })}
      {!visibleDays.length && (
        <div className="empty">
          {filter !== "all"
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
                  <Link className="pill ghost" href="/admin" aria-label="Edit events">
                    <span className="long">Edit events</span>
                    <span className="short glyph" aria-hidden>✎</span>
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
            Raves, parties and festivals coming up, all in one place. Tap an event to save it to your plans,
            or ↗ for tickets. Sign in when you want to keep your picks and share them with friends.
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
          {me && (
            <div className="filters" role="group" aria-label="Filter events">
              {filterBtn("all", "All")}
              {filterBtn("going", "Going")}
              {filterBtn("ticket", "Got tickets")}
              {filterBtn("need", "Still to buy")}
              {friends.length > 0 && !viewing && filterBtn("friends", "Friends going")}
            </div>
          )}
          <div className="seg" role="group" aria-label="Layout">
            <button type="button" className="vb-list" onClick={() => setView("list")}>List</button>
            <button type="button" className="vb-grid" onClick={() => setView("grid")}>Calendar</button>
          </div>
        </div>
      </div>

      {me && (
        <p className="hint">
          {viewing ? (
            <>These are {firstName(viewing.name)}&rsquo;s picks. Tap &ldquo;Me&rdquo; to go back to yours.</>
          ) : (
            <>
              Tap an event once for <i className="sw want" /> want to go, again for <i className="sw tix" /> got
              ticket, and again to clear it. ↗ opens tickets and info.
              {friends.length > 0 ? (
                <> Faces show which friends are going.</>
              ) : (
                <>
                  {" "}
                  <Link href="/friends">Share your calendar with friends →</Link>
                </>
              )}
            </>
          )}
        </p>
      )}

      <div id="grid">{grid}</div>
      <div id="list">{list}</div>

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
        <Link href="/privacy">Privacy</Link>
        <Link href="/terms">Terms</Link>
      </footer>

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
