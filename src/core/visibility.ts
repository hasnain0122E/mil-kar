import type { Case, NeedType, Pledge } from "./types";

export interface GapView {
  level: "gap";
  id: string;
  needType: NeedType;
  headline: string;
  amountNeeded: number;
  pledged: number;
  remaining: number;
  /** Pledge amounts for the funding bar, oldest first. No names or IDs. */
  segments: number[];
  neededBy: string | null;
  funded: boolean;
}

export interface FullView extends Omit<GapView, "level"> {
  level: "full";
  patientName: string;
  hospitalName: string;
  summaryEn: string;
  summaryUr: string;
}

export const totalPledged = (pledges: Pick<Pledge, "amount">[]) =>
  pledges.reduce((sum, p) => sum + p.amount, 0);

export const segmentsOf = (pledges: Pick<Pledge, "amount" | "createdAt">[]) =>
  [...pledges].sort((a, b) => a.createdAt.localeCompare(b.createdAt)).map((p) => p.amount);

/**
 * The ONLY way a partner organisation may receive case data.
 * Fields are listed one by one so that a new Case field is private by default.
 * Phone, CNIC hash, applicant name and family token are never included.
 */
export function partnerView(c: Case, pledges: Pledge[], orgId: string): GapView | FullView | null {
  const visible = c.status === "verified" || c.status === "funded" || c.status === "closed";
  if (!visible || c.sharing === "private" || !c.consentGap) return null;

  const pledged = totalPledged(pledges);
  const base = {
    id: c.id,
    needType: c.needType,
    headline: c.publicHeadline,
    amountNeeded: c.amountNeeded,
    pledged,
    remaining: Math.max(0, c.amountNeeded - pledged),
    segments: segmentsOf(pledges),
    neededBy: c.neededBy,
    funded: pledged >= c.amountNeeded,
  };

  const hasPledged = pledges.some((p) => p.orgId === orgId && p.amount > 0);
  if (c.sharing === "full" && c.consentFull && hasPledged) {
    return {
      ...base,
      level: "full",
      patientName: c.patientName,
      hospitalName: c.hospitalName,
      summaryEn: c.summaryEn,
      summaryUr: c.summaryUr,
    };
  }
  return { ...base, level: "gap" };
}
