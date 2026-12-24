import { accessLogId } from "@/core/rules";
import { HttpError, json, pathId, requirePartner, route } from "@/server/http";
import { aboutMe, partnerCase } from "@/server/partner";

export const GET = route(async (_req: Request, ctx: RouteContext<"/api/org/cases/[id]">) => {
  const { store, org } = await requirePartner();
  const id = await pathId(ctx);
  const [c, pledges, orgs] = await Promise.all([store.getCase(id), store.listPledges(id), store.listOrgs()]);
  const view = c && partnerCase(c, pledges, orgs, org, "allowed");
  if (!view) throw new HttpError(404, "Case not found");

  if (view.level === "full") {
    const now = new Date();
    await store.addAccessLog({
      id: accessLogId(id, org.id, now.getTime()),
      caseId: id,
      actor: org.name,
      action: "Opened the full case",
      at: now.toISOString(),
    });
  }
  return json({ me: aboutMe(org), case: view });
});
