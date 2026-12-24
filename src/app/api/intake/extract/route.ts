import { karachiDate } from "@/server/dates";
import { extractCase, type Media } from "@/server/gemini";
import { HttpError, json, route } from "@/server/http";

const MAX_BYTES = 8 * 1024 * 1024;
const AUDIO = ["audio/webm", "audio/mp4", "audio/m4a", "audio/ogg", "audio/mpeg", "audio/wav", "audio/aac"];
const IMAGE = ["image/jpeg", "image/png", "image/webp"];

async function media(value: FormDataEntryValue | null, allowed: string[]): Promise<Media | undefined> {
  if (!(value instanceof File) || value.size === 0) return undefined;
  const mimeType = value.type.split(";")[0].trim().toLowerCase();
  if (!allowed.includes(mimeType)) throw new HttpError(400, "This file type is not supported");
  return {
    mimeType: mimeType === "audio/mp4" ? "audio/m4a" : mimeType, // iPhone recordings
    base64: Buffer.from(await value.arrayBuffer()).toString("base64"),
  };
}

export const POST = route(async (req: Request) => {
  if (Number(req.headers.get("content-length")) > MAX_BYTES) throw new HttpError(413, "Please keep it under 8 MB");
  const form = await req.formData().catch(() => {
    throw new HttpError(400, "Send a form with text, audio or image");
  });
  const typed = form.get("text");
  const text = typeof typed === "string" ? typed.trim() : "";
  if (text.length > 5000) throw new HttpError(400, "Please write less than 5,000 letters");
  const audio = await media(form.get("audio"), AUDIO);
  const image = await media(form.get("image"), IMAGE);
  if (!text && !audio && !image) throw new HttpError(400, "Add a voice note, a photo or some text");
  if (((audio?.base64.length ?? 0) + (image?.base64.length ?? 0)) * 0.75 > MAX_BYTES) {
    throw new HttpError(413, "Please keep it under 8 MB");
  }

  try {
    return json(await extractCase({ text, audio, image, today: karachiDate() }));
  } catch (error) {
    const e = error as { name?: string; status?: number };
    console.error("Gemini failed:", e.name, e.status ?? "");
    throw new HttpError(502, "We could not read this. Please fill in the form");
  }
});
