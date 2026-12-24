import { findDuplicates } from "@/core/duplicates";
import { totalPledged } from "@/core/visibility";
import { json, requireStaff, route } from "@/server/http";

export const GET = route(async () => {
  const { store } = await requireStaff();
  const [cases, pledges] = await Promise.all([store.listCases(), store.listPledges()]);
  cases.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return json({
    cases: cases.map((c) => ({
      id: c.id,
      needType: c.needType,
      status: c.status,
      sharing: c.sharing,
      applicantName: c.applicantName,
      patientName: c.patientName,
      publicHeadline: c.publicHeadline,
      amountNeeded: c.amountNeeded,
      pledged: totalPledged(pledges.filter((p) => p.caseId === c.id)),
      neededBy: c.neededBy,
      createdAt: c.createdAt,
      possibleDuplicates: findDuplicates(c, cases).length,
    })),
  });
});
