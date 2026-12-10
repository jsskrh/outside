"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setWent } from "@/app/actions";
import { formatDay } from "@/lib/dates";
import type { RecapEvent } from "@/lib/recap";

/** "Did you go?" for picked events nobody answered yet, so the recap counts
 *  them properly. */
export function RecapWent({ events }: { events: RecapEvent[] }) {
  const router = useRouter();
  const [done, setDone] = useState<Set<string>>(new Set());
  const [, startTransition] = useTransition();
  const left = events.filter((e) => !done.has(e.id));
  if (!left.length) return null;

  function answer(id: string, went: boolean) {
    setDone((d) => new Set(d).add(id));
    setWent(id, went).then(() => startTransition(() => router.refresh()));
  }

  return (
    <section className="card wentnote recapwent">
      <h5>Did you go? This makes your recap accurate</h5>
      {left.map((e) => (
        <div key={e.id} className="wentrow">
          <span className="nm">
            {e.name}
            <small>{formatDay(e.date)}</small>
          </span>
          <button type="button" className="pill pri" onClick={() => answer(e.id, true)}>
            Went
          </button>
          <button type="button" className="pill ghost" onClick={() => answer(e.id, false)}>
            Didn&rsquo;t go
          </button>
        </div>
      ))}
    </section>
  );
}
