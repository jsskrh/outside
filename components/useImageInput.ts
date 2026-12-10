"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type DragEvent } from "react";
import { fetchImageForUpload } from "@/app/actions";

const asFile = (blob: Blob) => new File([blob], "image", { type: blob.type });

/** An image by its address: a data: URL here, or an Instagram image fetched
 *  by the server (the browser isn't allowed to load it itself). */
async function fromUrl(url: string): Promise<File | null> {
  if (url.startsWith("data:image/")) return asFile(await (await fetch(url)).blob());
  if (!/^https?:\/\//i.test(url)) return null;
  const r = await fetchImageForUpload(url);
  if (!r.ok) throw new Error(r.error);
  return asFile(await (await fetch(r.dataUrl)).blob());
}

/** The image in a drop or paste: a file, or an image from another page (by
 *  its address). Reads `dt` straight away, while the browser still allows it. */
function imageFrom(dt: DataTransfer): Promise<File | null> {
  const file = [...dt.files].find((f) => f.type.startsWith("image/"));
  if (file) return Promise.resolve(file);
  const html = dt.getData("text/html");
  const src = html ? new DOMParser().parseFromString(html, "text/html").querySelector("img")?.getAttribute("src") : null;
  const url = src || dt.getData("text/uri-list").split("\n").find((l) => l.trim() && !l.startsWith("#")) || "";
  return url ? fromUrl(url.trim()) : Promise.resolve(null);
}

const hasImage = (dt: DataTransfer) =>
  [...dt.items].some((i) => i.type.startsWith("image/")) || /<img\s/i.test(dt.getData("text/html"));

/** The image on the clipboard, for a Paste button (the browser may ask first). */
async function imageFromClipboard(): Promise<File | null> {
  const items = await navigator.clipboard.read();
  for (const item of items) {
    const type = item.types.find((t) => t.startsWith("image/"));
    if (type) return asFile(await item.getType(type));
  }
  for (const item of items) {
    if (!item.types.includes("text/plain")) continue;
    const text = (await (await item.getType("text/plain")).text()).trim();
    if (/^https?:\/\/\S+$/.test(text)) return fromUrl(text);
  }
  return null;
}

const noSubscribe = () => () => {};

/** Drag-and-drop and paste for an image field: drop a file or an image from
 *  another tab onto `dropProps`, press ⌘V anywhere outside a text box, or use
 *  `paste()` from a button. Each image found goes to `onFile`. */
export function useImageInput(onFile: (file: File) => void | Promise<void>) {
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  // Only offered where the browser can read images off the clipboard (never
  // during server rendering).
  const canPaste = useSyncExternalStore(
    noSubscribe,
    () => typeof navigator.clipboard?.read === "function",
    () => false,
  );
  const latest = useRef(onFile);
  useEffect(() => {
    latest.current = onFile;
  });

  const take = async (get: () => Promise<File | null>) => {
    setError("");
    setBusy(true);
    try {
      const file = await get();
      if (file) await latest.current(file);
      else setError("That wasn’t an image.");
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Couldn’t use that image.");
    } finally {
      setBusy(false);
    }
  };
  const takeRef = useRef(take);
  useEffect(() => {
    takeRef.current = take;
  });

  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest?.("input, textarea, [contenteditable='true']")) return;
      const dt = e.clipboardData;
      if (!dt || !hasImage(dt)) return;
      e.preventDefault();
      takeRef.current(() => imageFrom(dt));
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, []);

  const dropProps = {
    onDragOver: (e: DragEvent) => {
      e.preventDefault();
      setOver(true);
    },
    onDragLeave: () => setOver(false),
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOver(false);
      const dt = e.dataTransfer;
      take(() => imageFrom(dt));
    },
  };

  return { over, busy, error, canPaste, dropProps, paste: () => take(imageFromClipboard) };
}
