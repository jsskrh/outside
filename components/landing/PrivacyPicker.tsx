"use client";

import Image from "next/image";
import { useState } from "react";
import concert from "./images/concert.jpg";
import seenByCloseFriends from "./images/seen-by-close-friends.jpg";
import seenByFriends from "./images/seen-by-friends.jpg";
import seenByMe from "./images/seen-by-me.jpg";
import css from "./landing.module.css";

const AUDIENCES = [
  { label: "Only me", note: "Only you can see this", photo: seenByMe, at: css.atMe },
  { label: "Close friends", note: "Seen by Ada and Kemi", photo: seenByCloseFriends, at: css.atClose },
  { label: "Friends", note: "Seen by all 24 friends", photo: seenByFriends, at: "" },
];

/** A sample of choosing who sees a plan. Nothing is saved. */
export function PrivacyPicker() {
  const [picked, setPicked] = useState(0);
  return (
    <section className={`${css.bleed} ${css.privacy}`}>
      <div className={css.photo}>
        {AUDIENCES.map((a, i) => (
          <Image
            key={a.label}
            src={a.photo}
            alt=""
            fill
            sizes="(max-width: 999px) 960px, 100vw"
            className={i === picked ? `${a.at} ${css.shown}` : a.at}
          />
        ))}
      </div>
      <h2>You choose who sees your plans.</h2>
      <div className={css.picker}>
        <div className={css.options} role="group" aria-label="Who sees this plan">
          {AUDIENCES.map((a, i) => (
            <button key={a.label} type="button" aria-pressed={i === picked} onClick={() => setPicked(i)}>
              {a.label}
            </button>
          ))}
        </div>
        <div className={css.plan}>
          <div className={css.planPhoto}>
            <Image src={concert} alt="" fill sizes="88px" />
          </div>
          <div>
            <b>Going to a concert</b>
            <span aria-live="polite">{AUDIENCES[picked].note}</span>
          </div>
        </div>
      </div>
    </section>
  );
}
