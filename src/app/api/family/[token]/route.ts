import { z } from "zod";
import { segmentsOf, totalPledged } from "@/core/visibility";
import { check, HttpError, json, route } from "@/server/http";
import { getStore } from "@/server/store";

const Token = z.string().regex(/^[\w-]{32}$/, "This link is not valid");

export const GET = route(async (_req: Request, ctx: RouteContext<"/api/family/[token]">) => {
  const token = check(Token, (await ctx.params).token);
  const store = await getStore();
  const c = await store.getCaseByToken(token);
  if (!c) throw new HttpError(404, "This link is not valid");
  const pledges = await store.listPledges(c.id);
  const pledged = totalPledged(pledges);
  return json({
    needType: c.needType,
    status: c.status,
    amountNeeded: c.amountNeeded,
    pledged,
    remaining: Math.max(0, c.amountNeeded - pledged),
    segments: segmentsOf(pledges),
    neededBy: c.neededBy,
  });
});
