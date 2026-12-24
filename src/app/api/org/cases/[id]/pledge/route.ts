import { z } from "zod";
import { json, mustSucceed, pathId, readJson, requirePartner, route, Rupees } from "@/server/http";

export const POST = route(async (req: Request, ctx: RouteContext<"/api/org/cases/[id]/pledge">) => {
  const { store, org } = await requirePartner();
  const id = await pathId(ctx);
  const { amount } = await readJson(req, z.strictObject({ amount: Rupees }));
  mustSucceed(await store.pledge(id, org, amount));
  return json({ ok: true });
});
