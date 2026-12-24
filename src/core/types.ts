import { z } from "zod";

// Single source of truth for data shapes. See specs/design.md.

export const NeedType = z.enum(["medical", "ration", "food"]);
export type NeedType = z.infer<typeof NeedType>;

export const CaseStatus = z.enum(["submitted", "verified", "funded", "closed", "rejected"]);
export type CaseStatus = z.infer<typeof CaseStatus>;

export const SharingLevel = z.enum(["private", "gap", "full"]);
export type SharingLevel = z.infer<typeof SharingLevel>;

export const PledgeStatus = z.enum(["pledged", "paid_to_hospital", "hospital_confirmed"]);
export type PledgeStatus = z.infer<typeof PledgeStatus>;

/** What Gemini returns. Every field may be null: the model must never guess. */
export const DraftCase = z.object({
  needType: NeedType.nullable(),
  applicantName: z.string().nullable(),
  patientName: z.string().nullable(),
  relationship: z.string().nullable(),
  hospitalName: z.string().nullable(),
  area: z.string().nullable(),
  amountNeeded: z.number().nullable(),
  neededBy: z.string().nullable(), // YYYY-MM-DD
  summaryEn: z.string().nullable(),
  summaryUr: z.string().nullable(),
  publicHeadline: z.string().nullable(), // must not identify anyone
  missingInfo: z.array(z.string()),
});
export type DraftCase = z.infer<typeof DraftCase>;

export interface Org {
  id: string;
  name: string;
  kind: "host" | "partner";
  /** Most this organisation gives to one case, in rupees. */
  maxPerCase: number;
  supports: NeedType[];
  /** Null until the organisation joins. The host is joined from the start. */
  joinedAt: string | null;
  createdAt: string;
}

export interface Case {
  id: string;
  /** Unguessable. Gives the family access to its own status page. */
  familyToken: string;
  needType: NeedType;
  status: CaseStatus;
  sharing: SharingLevel;
  consentGap: boolean;
  consentFull: boolean;
  applicantName: string;
  phone: string;
  /** HMAC of the CNIC. The raw number is never stored. */
  cnicHash: string | null;
  patientName: string;
  hospitalName: string;
  area: string;
  amountNeeded: number;
  neededBy: string | null; // YYYY-MM-DD
  summaryEn: string;
  summaryUr: string;
  publicHeadline: string;
  hospitalCallConfirmed: boolean;
  estimateFileId: string | null;
  createdAt: string;
  verifiedAt: string | null;
  fundedAt: string | null;
}

export interface Pledge {
  id: string; // `${caseId}_${orgId}`: one pledge per organisation per case
  caseId: string;
  orgId: string;
  orgName: string;
  amount: number;
  status: PledgeStatus;
  createdAt: string;
}

export interface AccessLog {
  id: string;
  caseId: string;
  actor: string;
  action: string;
  at: string;
}
