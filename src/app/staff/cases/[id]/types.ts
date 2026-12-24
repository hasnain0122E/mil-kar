import type { Split } from "@/core/split";
import type { AccessLog, Case, CaseStatus, Pledge } from "@/core/types";
import type { FullView, GapView } from "@/core/visibility";

export type CaseDetails = Omit<Case, "familyToken" | "cnicHash" | "estimateFileId"> & {
  hasCnic: boolean;
  hasPhoto: boolean;
};

/** What GET /api/staff/cases/[id] returns. */
export interface StaffCase {
  case: CaseDetails;
  duplicates: { caseId: string; reasons: string[]; applicantName: string; patientName: string; status: CaseStatus }[];
  pledges: Pledge[];
  segments: number[];
  me: { id: string; name: string; maxPerCase: number };
  split: Split;
  previews: { gap: GapView | null; full: FullView | null };
  accessLogs: AccessLog[];
}
