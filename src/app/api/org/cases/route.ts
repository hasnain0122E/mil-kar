import { json, requirePartner, route } from "@/server/http";
import { aboutMe, partnerCase } from "@/server/partner";

export const GET = route(async () => {
  const { store, org } = await requirePartner();
  const [cases, pledges, orgs] = await Promise.all([store.listCases(), store.listPledges(), store.listOrgs()]);
  cases.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return json({
    me: aboutMe(org),
    // Gap level only: opening a full case must go through the route that writes the access log.
    cases: cases.flatMap(
      (c) => partnerCase(c, pledges.filter((p) => p.caseId === c.id), orgs, org, "gap") ?? [],
    ),
  });
});
