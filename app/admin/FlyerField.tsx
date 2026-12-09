"use client";

import { startTransition, useActionState, useRef } from "react";
import { removeFlyer, setFlyer } from "@/app/actions";
import type { Flyer } from "@/lib/types";

const MAX_W = 1080;
const MAX_H = 1600;
const TARGET_BYTES = 900_000;

/** Shrinks a photo to phone size as a JPEG, lowering quality until it's
 *  under the upload limit. */
async function shrink(file: File): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_W / bitmap.width, MAX_H / bitmap.height);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#000"; // transparent PNGs get a black background, not white
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.86, 0.78, 0.7, 0.6, 0.5]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= TARGET_BYTES) return { blob, width, height };
  }
  throw new Error("too big");
}

/** Add, change or remove an event's flyer (shown in the event's details and
 *  in link previews). */
export function FlyerField({ eventId, flyer }: { eventId: string; flyer: Flyer | null }) {
  const [state, action, pending] = useActionState(setFlyer, null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    let shrunk;
    try {
      shrunk = await shrink(file);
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
