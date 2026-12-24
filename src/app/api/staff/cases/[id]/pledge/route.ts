import { z } from "zod";
import { json, mustSucceed, pathId, readJson, requireStaff, route, Rupees } from "@/server/http";

export const POST = route(async (req: Request, ctx: RouteContext<"/api/staff/cases/[id]/pledge">) => {
  const { store, host } = await requireStaff();
  const id = await pathId(ctx);
  const { amount } = await readJson(req, z.strictObject({ amount: Rupees }));
  mustSucceed(await store.pledge(id, host, amount));
  return json({ ok: true });
});
