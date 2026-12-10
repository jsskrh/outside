"use client";

import { startTransition, useActionState, useRef } from "react";
import { removeArtistPhoto, setArtistPhoto } from "@/app/actions";
import { shrinkImage } from "@/components/shrinkImage";
import { useImageInput } from "@/components/useImageInput";

/** Add, change or remove an artist's photo: pick a file, drop one (or an
 *  image from another tab) on the photo, or paste one. Photos are cropped
 *  square in the browser, so the artists grid lines up. */
export function PhotoField({ artistId, name, photo }: { artistId: string; name: string; photo: string | null }) {
  const [state, action, pending] = useActionState(setArtistPhoto, null);
  const input = useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    const fd = new FormData();
    fd.set("id", artistId);
    try {
      const shrunk = await shrinkImage(file, { maxW: 720, maxH: 720, square: true });
      fd.set("photo", new File([shrunk.blob], "photo.jpg", { type: "image/jpeg" }));
      fd.set("width", String(shrunk.width));
      fd.set("height", String(shrunk.height));
    } catch {
      // Sent without a photo, the action replies "Pick an image."
    }
    startTransition(() => action(fd));
  }
  const img = useImageInput(upload);
  const working = pending || img.busy;

  return (
    <div className="photofield">
      <div
        className={`aphoto big drop ${img.over ? "over" : ""}`}
        {...img.dropProps}
        onClick={() => input.current?.click()}
        title="Drop a photo here, paste one, or click to choose"
      >
        {photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- served from our own /img route
          <img src={photo} alt={name} />
        ) : (
          <span className="initials">{initials(name)}</span>
        )}
        {img.over && <span className="droptag">Drop to use this photo</span>}
      </div>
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
      <div className="btns">
        <button type="button" className="pill" disabled={working} onClick={() => input.current?.click()}>
          {working ? "Uploading…" : photo ? "Change photo" : "Add photo"}
        </button>
        {img.canPaste && (
          <button type="button" className="pill" disabled={working} onClick={img.paste}>
            Paste
          </button>
        )}
        {photo && (
          <form action={removeArtistPhoto}>
            <input type="hidden" name="id" value={artistId} />
            <button
              className="pill ghost bad"
              onClick={(e) => {
                if (!window.confirm("Remove this photo?")) e.preventDefault();
              }}
            >
              Remove
            </button>
          </form>
        )}
      </div>
      {img.error ? (
        <span className="err">{img.error}</span>
      ) : (
        state && (state.ok ? <span className="ok">{state.message}</span> : <span className="err">{state.error}</span>)
      )}
      <small className="hint">
        Drop a photo on the square, or copy one and paste it here. On Instagram: right-click their picture → Copy
        Image.
      </small>
    </div>
  );
}

/** "Kenny Blaq" → "KB"; "Aniko" → "AN". */
export function initials(name: string): string {
  const words = name.replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(Boolean);
  if (!words.length) return "?";
  return (words.length > 1 ? words[0][0] + words[1][0] : words[0].slice(0, 2)).toUpperCase();
}
