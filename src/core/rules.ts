import type { Case, Org, Pledge, PledgeStatus, SharingLevel } from "./types";
import { totalPledged } from "./visibility";

// Every rule that changes a case or a pledge. Pure functions: both stores run
// them inside one transaction, so the memory store and Firestore behave the same.

export type RefusalReason =
  | "not_found"
  | "not_open"
  | "not_allowed"
  | "no_consent"
  | "call_needed"
  | "bad_amount"
  | "too_much"
  | "below_pledged"
  | "locked";

export interface Refusal {
  ok: false;
  reason: RefusalReason;
  error: string;
  /** The most this organisation can pledge now. */
  remaining?: number;
}
export type Change = { ok: true; patch: Partial<Case>; pledge?: Pledge } | Refusal;

const refuse = (reason: RefusalReason, error: string, remaining?: number): Refusal => ({
  ok: false,
  reason,
  error,
  ...(remaining === undefined ? {} : { remaining }),
});

export const NEXT_STATUS: Record<PledgeStatus, PledgeStatus | null> = {
  pledged: "paid_to_hospital",
  paid_to_hospital: "hospital_confirmed",
  hospital_confirmed: null,
};
const ACCESS_WINDOW_MS = 10 * 60 * 1000;

export const rupees = (n: number) => `Rs ${new Intl.NumberFormat("en-IN").format(n)}`;

export const isOpen = (c: Pick<Case, "status">) => c.status === "verified" || c.status === "funded";

/** Same ID for the same organisation and case within ten minutes. */
export const accessLogId = (caseId: string, orgId: string, nowMs: number) =>
  `${caseId}_${orgId}_${Math.floor(nowMs / ACCESS_WINDOW_MS)}`;

/** Status of an open case, worked out from its pledges. */
function funding(c: Case, amountNeeded: number, pledges: Pledge[], now: string) {
  if (totalPledged(pledges) < amountNeeded) return { status: "verified" as const, fundedAt: null };
  const allConfirmed = pledges.every((p) => p.status === "hospital_confirmed");
  return {
    status: allConfirmed ? ("closed" as const) : ("funded" as const),
    fundedAt: c.fundedAt ?? now,
  };
}

export function makePledge(
  c: Case,
  pledges: Pledge[],
  org: Pick<Org, "id" | "name" | "kind">,
  amount: number,
  now: string,
): Change {
  if (org.kind !== "host" && (c.sharing === "private" || !c.consentGap)) {
    return refuse("not_found", "Case not found");
  }
  if (!isOpen(c)) return refuse("not_open", "This case is not open for pledges");
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    return refuse("bad_amount", "Enter a whole number of rupees above 0");
  }
  const mine = pledges.find((p) => p.orgId === org.id);
  if (mine && mine.status !== "pledged") {
    return refuse("locked", "This pledge is already paid, so it cannot be changed");
  }
  const others = pledges.filter((p) => p.orgId !== org.id);
  const remaining = Math.max(0, c.amountNeeded - totalPledged(others));
  if (amount > remaining) {
    const error =
      remaining === 0 ? "This case is already fully funded" : `Only ${rupees(remaining)} is still needed`;
    return refuse("too_much", error, remaining);
  }
  const pledge: Pledge = {
    id: `${c.id}_${org.id}`,
    caseId: c.id,
    orgId: org.id,
    orgName: org.name,
    amount,
    status: "pledged",
    createdAt: mine?.createdAt ?? now,
  };
  return { ok: true, pledge, patch: funding(c, c.amountNeeded, [...others, pledge], now) };
}

export function movePledge(
  c: Case,
  pledges: Pledge[],
  pledgeId: string,
  status: PledgeStatus,
  now: string,
): Change {
  const old = pledges.find((p) => p.id === pledgeId);
  if (!old) return refuse("not_found", "Pledge not found");
  if (!isOpen(c)) return refuse("not_open", "This case is not open");
  if (NEXT_STATUS[old.status] !== status) return refuse("not_allowed", "A pledge moves one step forward at a time");
  const pledge = { ...old, status };
  const all = pledges.map((p) => (p.id === pledgeId ? pledge : p));
  return { ok: true, pledge, patch: funding(c, c.amountNeeded, all, now) };
}

/** Caseworker corrections. Consent, status and sharing are never edited here. */
export type CaseEdit = Partial<
  Omit<
    Case,
    | "id"
    | "familyToken"
    | "status"
    | "sharing"
    | "consentGap"
    | "consentFull"
    | "estimateFileId"
    | "createdAt"
    | "verifiedAt"
    | "fundedAt"
  >
>;

export function editCase(c: Case, pledges: Pledge[], edit: CaseEdit, now: string): Change {
  const next = { ...c, ...edit };
  const waiting = c.status === "submitted" || c.status === "rejected";
  if (!waiting && next.needType === "medical" && !next.hospitalCallConfirmed) {
    return refuse("call_needed", "A verified medical case needs the hospital call");
  }
  if (edit.amountNeeded === undefined) return { ok: true, patch: edit };

  const pledged = totalPledged(pledges);
  if (edit.amountNeeded < pledged) {
    return refuse("below_pledged", `${rupees(pledged)} is already pledged, so the amount cannot be lower`);
  }
  return {
    ok: true,
    patch: { ...edit, ...(isOpen(c) ? funding(c, edit.amountNeeded, pledges, now) : {}) },
  };
}

export function decide(c: Case, action: "verify" | "reject", now: string): Change {
  if (c.status !== "submitted") return refuse("not_allowed", "This case was already decided");
  if (action === "reject") return { ok: true, patch: { status: "rejected" } };
  if (c.needType === "medical" && !c.hospitalCallConfirmed) {
    return refuse("call_needed", "Confirm the hospital call before verifying");
  }
  return { ok: true, patch: { status: "verified", verifiedAt: now } };
}

export function setSharing(c: Case, sharing: SharingLevel): Change {
  if (!isOpen(c)) return refuse("not_open", "Verify the case before sharing it");
  if (sharing !== "private" && !c.consentGap) {
    return refuse("no_consent", "The family did not agree to share this need");
  }
  if (sharing === "full" && !c.consentFull) {
    return refuse("no_consent", "The family did not agree to share the full case");
  }
  return { ok: true, patch: { sharing } };
}
