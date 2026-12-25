import { AppNav } from "@/components/AppNav";
import { connection } from "next/server";
import { Suspense } from "react";
import { countPendingSuggestions, getPlanner, toPerson } from "@/lib/data";
import { todayISO, windowStart } from "@/lib/dates";
import { getMe, isAdmin } from "@/lib/session";
import { EVENT_TYPES } from "@/lib/types";
import Planner from "../Planner";

export default function Discover({ searchParams }: PageProps<"/discover">) {
  return (
    <Suspense fallback={<Loading />}>
      <PlannerData searchParams={searchParams} />
    </Suspense>
  );
}

async function PlannerData({ searchParams }: Pick<PageProps<"/discover">, "searchParams">) {
  await connection(); // per-request: reads the session cookie and the database
  const [sp, me] = await Promise.all([searchParams, getMe()]);
  const today = todayISO();
  const admin = await isAdmin(me);
  const waiting = admin ? await countPendingSuggestions() : 0;
  const { events, communities, djs, myPicks, myWent, friends } = await getPlanner(me, windowStart(today));
  const view = typeof sp.view === "string" ? sp.view : null;
  const toast = sp.deleted === "1" ? "Your account was deleted." : null;
  // ?e=<id> opens that event's details (links from event pages land here).
  const openEvent = typeof sp.e === "string" ? sp.e : null;
  // The landing page links here with ?type=<kind> and ?signin=1.
  const type = EVENT_TYPES.find((t) => t === sp.type) ?? null;
  return (
    <Planner
      events={events}
      communities={communities}
      djs={djs}
      me={
        me
          ? {
              ...toPerson(me),
              isAdmin: admin,
              waiting,
              follows: (me.follows ?? []).map((f) => ({ id: f.id.toHexString(), since: f.since.toISOString() })),
            }
          : null
      }
      initialPicks={myPicks}
      initialWent={myWent}
      friends={friends}
      today={today}
      initialViewing={view}
      initialToast={toast}
      initialEvent={openEvent}
      initialType={type}
      initialSignIn={!me && sp.signin === "1"}
    />
  );
}

function Loading() {
  return (
    <>
      <AppNav current="discover" />
      <main className="page discover">
        <div className="skel" aria-busy="true" aria-label="Loading">
          <i style={{ height: 44, width: "50%" }} />
          <i style={{ height: 76 }} />
          <i style={{ height: 44 }} />
          <i style={{ height: 110 }} />
          <i style={{ height: 110 }} />
        </div>
      </main>
    </>
  );
}
