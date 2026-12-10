"use client";

import { startTransition, useActionState, useRef } from "react";
import { removeFlyer, setFlyer } from "@/app/actions";
import { shrinkImage } from "@/components/shrinkImage";
import type { Flyer } from "@/lib/types";

/** Add, change or remove an event's flyer (shown in the event's details and
 *  in link previews). */
export function FlyerField({ eventId, flyer }: { eventId: string; flyer: Flyer | null }) {
  const [state, action, pending] = useActionState(setFlyer, null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    let shrunk;
    try {
      shrunk = await shrinkImage(file, { maxW: 1080, maxH: 1600 });
    } catch {
      startTransition(() => action(errorForm()));
      return;
    }
    const fd = new FormData();
    fd.set("id", eventId);
    fd.set("flyer", new File([shrunk.blob], "flyer.jpg", { type: "image/jpeg" }));
    fd.set("width", String(shrunk.width));
    fd.set("height", String(shrunk.height));
    startTransition(() => action(fd));
  }

  // An empty form makes the action reply with "Pick an image."
  const errorForm = () => {
    const fd = new FormData();
    fd.set("id", eventId);
    return fd;
  };

  return (
    <div className="flyerfield">
      {flyer && (
        <a href={flyer.url} target="_blank" rel="noopener noreferrer" className="thumb" title="Open full size">
          {/* eslint-disable-next-line @next/next/no-img-element -- served from our own /img route */}
          <img src={flyer.url} alt="Flyer" width={flyer.width} height={flyer.height} />
        </a>
      )}
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (file) upload(file);
        }}
      />
      <button type="button" className="pill" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? "Uploading…" : flyer ? "Change flyer" : "Add flyer"}
      </button>
      {flyer && (
        <form action={removeFlyer}>
          <input type="hidden" name="id" value={eventId} />
          <button
            className="pill ghost bad"
            onClick={(e) => {
              if (!window.confirm("Remove this flyer?")) e.preventDefault();
            }}
          >
            Remove
          </button>
        </form>
      )}
      {state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)}
    </div>
  );
}
