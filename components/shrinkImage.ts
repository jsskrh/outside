const TARGET_BYTES = 900_000;

/** Shrinks a photo in the browser to fit `maxW` × `maxH` as a JPEG, lowering
 *  quality until it's under the upload limit. With `square`, the middle of
 *  the photo is cropped to a square first. */
export async function shrinkImage(
  file: File,
  { maxW, maxH, square = false }: { maxW: number; maxH: number; square?: boolean },
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sw = square ? side : bitmap.width;
  const sh = square ? side : bitmap.height;
  const scale = Math.min(1, maxW / sw, maxH / sh);
  const width = Math.round(sw * scale);
  const height = Math.round(sh * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no canvas");
  ctx.fillStyle = "#000"; // transparent PNGs get a black background, not white
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, width, height);
  bitmap.close();
  for (const quality of [0.86, 0.78, 0.7, 0.6, 0.5]) {
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= TARGET_BYTES) return { blob, width, height };
  }
  throw new Error("too big");
}
