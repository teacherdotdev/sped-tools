// The files a Story PDF draws and carries, found in the browser: ARASAAC pictograms
// from ARASAAC (or this device, when recolored), and the Adult's photos from the
// browser database.
import { lineArtUrl, pictogramUrl } from "@sped-tools/shared/arasaac/api.ts";
import { recoloredUrl } from "@sped-tools/shared/arasaac/saved.ts";
import { getUpload, putUpload } from "@sped-tools/shared/uploads/db.ts";
import { HIGH_CONTRAST_LINES } from "#lib/page/geometry.ts";
import type { Story, SymbolRef } from "#lib/types.ts";
import type { CarriedPhoto, PictureFile } from "./storyPdf.ts";

async function bytesOf(url: string): Promise<Uint8Array> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Couldn't load ${url}`);
  return new Uint8Array(await response.arrayBuffer());
}

/** A picture's file as the Story PDF draws it, or `null` if it can't be found. */
export async function pictureFile(
  ref: SymbolRef,
  highContrast: boolean,
): Promise<PictureFile | null> {
  if (ref.kind === "upload") {
    const record = await getUpload(ref.id);
    if (!record) return null;
    const bytes = new Uint8Array(await record.blob.arrayBuffer());
    return { bytes, type: record.blob.type === "image/png" ? "png" : "jpg" };
  }
  if (highContrast) {
    return { bytes: await tinted(lineArtUrl(ref.id)), type: "png" };
  }
  const look = { skin: ref.skin, hair: ref.hair };
  const url =
    look.skin || look.hair
      ? await recoloredUrl(ref.id, look)
      : pictogramUrl(ref.id, 500);
  return { bytes: await bytesOf(url), type: "png" };
}

/** A black line drawing, redrawn in high contrast's bright yellow. */
async function tinted(url: string): Promise<Uint8Array> {
  const blob = new Blob([(await bytesOf(url)) as Uint8Array<ArrayBuffer>]);
  const bitmap = await createImageBitmap(blob);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No canvas");
  context.drawImage(bitmap, 0, 0);
  context.globalCompositeOperation = "source-in";
  context.fillStyle = HIGH_CONTRAST_LINES;
  context.fillRect(0, 0, canvas.width, canvas.height);
  const png = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/png"),
  );
  if (!png) throw new Error("Couldn't redraw the picture");
  return new Uint8Array(await png.arrayBuffer());
}

/** The Adult's photos a Story uses, to carry inside its PDF. */
export async function photosOf(story: Story): Promise<CarriedPhoto[]> {
  const ids = new Set(
    story.pages.flatMap((page) =>
      page.pictures.flatMap((ref) => (ref.kind === "upload" ? [ref.id] : [])),
    ),
  );
  const photos: CarriedPhoto[] = [];
  for (const id of ids) {
    const record = await getUpload(id);
    if (!record) continue;
    photos.push({
      id,
      name: record.name,
      type: record.blob.type || "image/jpeg",
      bytes: new Uint8Array(await record.blob.arrayBuffer()),
    });
  }
  return photos;
}

/** Put the photos from a Story PDF in this browser's photo library, if not there. */
export async function keepPhotos(photos: CarriedPhoto[]): Promise<void> {
  for (const photo of photos) {
    if (await getUpload(photo.id)) continue;
    await putUpload({
      id: photo.id,
      name: photo.name,
      blob: new Blob([photo.bytes as Uint8Array<ArrayBuffer>], {
        type: photo.type,
      }),
      createdAt: Date.now(),
    });
  }
}
