import type { CaseStatus, NeedType, PledgeStatus, SharingLevel } from "@/core/types";

export const NEED_LABEL: Record<NeedType, string> = { medical: "Medical", ration: "Ration", food: "Food" };

export const STATUS_LABEL: Record<CaseStatus, string> = {
  submitted: "New",
  verified: "Verified",
  funded: "Funded",
  closed: "Closed",
  rejected: "Rejected",
};

export const SHARING_LABEL: Record<SharingLevel, string> = {
  private: "Private",
  gap: "Gap only",
  full: "Full case",
};

export function pledgeLabel(need: NeedType, status: PledgeStatus) {
  const medical = need === "medical";
  if (status === "pledged") return "Pledged";
  if (status === "paid_to_hospital") return medical ? "Paid to hospital" : "Handed over";
  return medical ? "Hospital confirmed" : "Confirmed";
}
