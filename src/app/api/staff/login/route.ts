import { z } from "zod";
import { HttpError, json, readJson, route } from "@/server/http";
import { HOST_ID } from "@/server/seed";
import { pinMatches, startSession } from "@/server/session";

export const POST = route(async (req: Request) => {
  const { pin } = await readJson(req, z.strictObject({ pin: z.string().min(1).max(100) }));
  if (!pinMatches(pin)) {
    await new Promise((done) => setTimeout(done, 500));
    throw new HttpError(401, "Wrong PIN");
  }
  await startSession("staff", HOST_ID);
  return json({ ok: true });
});
