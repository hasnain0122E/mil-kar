import { z } from "zod";
import { setSharing } from "@/core/rules";
import { SharingLevel } from "@/core/types";
import { json, mustSucceed, pathId, readJson, requireStaff, route } from "@/server/http";

export const POST = route(async (req: Request, ctx: RouteContext<"/api/staff/cases/[id]/sharing">) => {
  const { store } = await requireStaff();
  const id = await pathId(ctx);
  const { sharing } = await readJson(req, z.strictObject({ sharing: SharingLevel }));
  mustSucceed(await store.updateCase(id, (c) => setSharing(c, sharing)));
  return json({ ok: true });
});
