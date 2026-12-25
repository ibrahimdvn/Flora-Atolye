import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { StoreError } from "./store";
const directory = () => join(process.env.MEDIA_DIRECTORY || "./data/uploads");
export async function saveImage(data: string) {
  const match = /^data:image\/(?:jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(data);
  if (!match) throw new StoreError("JPEG, PNG veya WebP görseli seçin.");
  const bytes = Buffer.from(match[1], "base64");
  if (bytes.length > 5 * 1024 * 1024) throw new StoreError("Görsel en fazla 5 MB olabilir.");
  let output: Buffer;
  try {
    const image = sharp(bytes, { limitInputPixels: 25000000 });
    const meta = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(meta.format || "")) throw new Error("format");
    output = await image.rotate().resize({ width: 1400, height: 1400, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
  } catch { throw new StoreError("Görsel okunamadı. Geçerli bir JPEG, PNG veya WebP seçin."); }
  const id = randomUUID() + ".webp";
  mkdirSync(directory(), { recursive: true });
  writeFileSync(join(directory(), id), output);
  return "/api/media/" + id;
}
export function readImage(id: string) {
  if (!/^[a-f0-9-]{36}\.webp$/.test(id)) throw new StoreError("Görsel bulunamadı.", 404);
  try { return readFileSync(join(directory(), id)); }
  catch { throw new StoreError("Görsel bulunamadı.", 404); }
}
