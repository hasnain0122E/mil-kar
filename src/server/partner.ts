import { suggestForCase } from "@/core/split";
import type { Case, Org, Pledge } from "@/core/types";
import { partnerView } from "@/core/visibility";

/** What one partner gets for one case: partnerView() plus its own numbers. Null if it may not see it. */
export function partnerCase(c: Case, pledges: Pledge[], orgs: Org[], org: Org, level: "gap" | "allowed") {
  // An organisation that has not pledged only ever gets the gap level.
  const view = partnerView(c, pledges, level === "gap" ? "" : org.id);
  if (!view) return null;
  const mine = pledges.find((p) => p.orgId === org.id);
  const share = suggestForCase(c, pledges, orgs).shares.find((s) => s.orgId === org.id);
  return {
    ...view,
    myPledge: mine ? { amount: mine.amount, status: mine.status } : null,
    mySuggestedShare: share?.amount ?? 0,
  };
}

export const aboutMe = (org: Org) => ({ name: org.name, maxPerCase: org.maxPerCase });
