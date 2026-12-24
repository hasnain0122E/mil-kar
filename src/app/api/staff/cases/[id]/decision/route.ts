import { z } from "zod";
import { decide } from "@/core/rules";
import { json, mustSucceed, pathId, readJson, requireStaff, route } from "@/server/http";

const Decision = z.strictObject({ action: z.enum(["verify", "reject"]) });

export const POST = route(async (req: Request, ctx: RouteContext<"/api/staff/cases/[id]/decision">) => {
  const { store } = await requireStaff();
  const id = await pathId(ctx);
  const { action } = await readJson(req, Decision);
  mustSucceed(await store.updateCase(id, (c) => decide(c, action, new Date().toISOString())));
  return json({ ok: true });
});
