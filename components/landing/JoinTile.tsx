"use client";

import { useState } from "react";
import css from "./landing.module.css";

/** A sample of tapping "I'm going". Nothing is saved. */
export function JoinTile() {
  const [going, setGoing] = useState(false);
  return (
    <div className={going ? `${css.join} ${css.joined}` : css.join}>
      <b aria-live="polite">{going ? "See you there." : "Join the rave?"}</b>
      <button type="button" className={css.btn} onClick={() => setGoing(!going)}>
        {going ? "Going" : "I’m going"}
      </button>
    </div>
  );
}
