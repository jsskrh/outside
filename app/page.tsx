import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { JoinTile } from "@/components/landing/JoinTile";
import { PrivacyPicker } from "@/components/landing/PrivacyPicker";
import ada from "@/components/landing/images/ada.jpg";
import beach from "@/components/landing/images/beach.jpg";
import comedy from "@/components/landing/images/comedy.jpg";
import festival from "@/components/landing/images/festival.jpg";
import hero from "@/components/landing/images/hero.jpg";
import kemi from "@/components/landing/images/kemi.jpg";
import missionDj from "@/components/landing/images/mission-dj.jpg";
import missionOutfit from "@/components/landing/images/mission-outfit.jpg";
import movie from "@/components/landing/images/movie.jpg";
import party from "@/components/landing/images/party.jpg";
import rave from "@/components/landing/images/rave.jpg";
import recapOutings from "@/components/landing/images/recap-outings.jpg";
import recapPhotos from "@/components/landing/images/recap-photos.jpg";
import recapRaves from "@/components/landing/images/recap-raves.jpg";
import tobi from "@/components/landing/images/tobi.jpg";
import zara from "@/components/landing/images/zara.jpg";
import css from "@/components/landing/landing.module.css";
import type { EventType } from "@/lib/types";

export const metadata: Metadata = { title: "Outside · Events and plans around you" };

const SIGN_IN = "/discover?signin=1";

const KINDS: { type: EventType; label: string; photo: StaticImageData }[] = [
  { type: "rave", label: "Raves", photo: rave },
  { type: "party", label: "Parties", photo: party },
  { type: "fest", label: "Festivals", photo: festival },
  { type: "comedy", label: "Comedy", photo: comedy },
  { type: "movie", label: "Movies", photo: movie },
];

const FRIENDS = [
  { name: "Ada", photo: ada },
  { name: "Tobi", photo: tobi },
  { name: "Zara", photo: zara },
  { name: "Kemi", photo: kemi },
];

const TASKS: { text: string; look?: string; photo?: StaticImageData; sizes?: string }[] = [
  { text: "Snap the best outfit", photo: missionOutfit, sizes: "(max-width: 999px) 110vw, 60vw" },
  { text: "Dance to three songs", look: css.lime },
  { text: "Get the DJ in action", photo: missionDj, sizes: "(max-width: 999px) 65vw, 40vw" },
  { text: "Try a food you’ve never had" },
  { text: "Meet someone new", look: css.todo },
];

const COUNTS = [
  { count: 9, label: "outings with friends", photo: recapOutings },
  { count: 4, label: "raves you danced at", photo: recapRaves },
  { count: 31, label: "photos you took", photo: recapPhotos },
];

/** What signed-out visitors see at the main address. next.config.ts sends
 *  signed-in people straight to Discover, so this page stays static. */
export default function Landing() {
  return (
    <main className={css.page}>
      <section className={`${css.bleed} ${css.hero}`}>
        <div className={css.photo}>
          <Image src={hero} alt="Friends in a concert crowd, one with her arm raised" fill preload fetchPriority="high" sizes="(max-width: 999px) 1110px, 100vw" />
        </div>
        <header className={css.head}>
          <Logo />
          <Link className={css.login} href={SIGN_IN}>
            Log in
          </Link>
        </header>
        <div className={css.heroRow}>
          <h1>
            Find events.
            <br />
            Go with
            <br />
            friends.
          </h1>
          <div className={css.pitch}>
            <p>
              Outside is the app for finding raves, parties, festivals, comedy and movies, and seeing which friends are
              going.
            </p>
            <Actions />
          </div>
        </div>
      </section>

      <section className={css.kinds}>
        <h2>Find your kind of event.</h2>
        <div className={css.kindRow}>
          {KINDS.map((k) => (
            <Link key={k.type} className={`${css.tile} ${css[k.type]}`} href={`/discover?type=${k.type}`}>
              <Photo src={k.photo} sizes="(max-width: 999px) 100vw, 37vw" />
              <b>{k.label}</b>
            </Link>
          ))}
        </div>
      </section>

      <section className={css.friends}>
        <h2>See which friends are going, then join them.</h2>
        <div className={css.friendRow}>
          {FRIENDS.map((f) => (
            <div key={f.name} className={`${css.tile} ${css.friend}`}>
              <Photo src={f.photo} sizes="(max-width: 999px) 50vw, 35vw" />
              <b>{f.name}</b>
            </div>
          ))}
          <JoinTile />
        </div>
      </section>

      <PrivacyPicker />

      <section className={css.mission}>
        <h2>Every event comes with a mission.</h2>
        <div className={css.progress}>
          5 things to do there, 4 done
          <div aria-hidden>
            {TASKS.map((t) => (
              <i key={t.text} />
            ))}
          </div>
        </div>
        <ul className={css.tasks}>
          {TASKS.map((t) => (
            <li key={t.text} className={`${css.tile} ${css.task} ${t.look ?? ""}`}>
              {t.photo && <Photo src={t.photo} sizes={t.sizes} />}
              <i className={css.check} />
              {t.text}
            </li>
          ))}
        </ul>
      </section>

      <section className={css.recap}>
        <h2>Your outings, recapped every month.</h2>
        <div className={css.counts}>
          {COUNTS.map((c) => (
            <div key={c.label} className={`${css.tile} ${css.count}`}>
              <Photo src={c.photo} sizes="(max-width: 699px) 100vw, 35vw" />
              <b>{c.count}</b>
              <span>{c.label}</span>
            </div>
          ))}
        </div>
      </section>

      <section className={`${css.bleed} ${css.close}`}>
        <Photo src={beach} sizes="(max-width: 999px) 960px, 100vw" />
        <div className={css.closeRow}>
          <h2>Go outside.</h2>
          <Actions />
        </div>
      </section>

      <footer className={css.foot}>
        <Logo />
        <nav aria-label="Footer">
          <Link href="/suggest">Add your event</Link>
          <Link href="/terms">Terms</Link>
          <Link href="/privacy">Privacy</Link>
          <Link href="/privacy#cookies">Cookies</Link>
        </nav>
      </footer>
    </main>
  );
}

function Logo() {
  return (
    <Link className={css.logo} href="/">
      Outside<i>.</i>
    </Link>
  );
}

function Actions() {
  return (
    <div className={css.actions}>
      <Link className={`${css.btn} ${css.primary}`} href={SIGN_IN}>
        Sign up free
      </Link>
      <Link className={css.btn} href="/discover">
        Browse events
      </Link>
    </div>
  );
}

/** A decorative photo filling its tile; the words on it say what it is. */
function Photo({ src, sizes }: { src: StaticImageData; sizes?: string }) {
  return (
    <div className={css.photo}>
      <Image src={src} alt="" fill sizes={sizes} />
    </div>
  );
}
