import { z } from "zod";
import { PledgeStatus } from "@/core/types";
import { json, mustSucceed, pathId, readJson, requireStaff, route } from "@/server/http";

export const POST = route(async (req: Request, ctx: RouteContext<"/api/staff/pledges/[id]/status">) => {
  const { store } = await requireStaff();
  const id = await pathId(ctx);
  const { status } = await readJson(req, z.strictObject({ status: PledgeStatus }));
  mustSucceed(await store.setPledgeStatus(id, status));
  return json({ ok: true });
});
