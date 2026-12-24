import type { Case } from "./types";

type Comparable = Pick<
  Case,
  "id" | "cnicHash" | "phone" | "patientName" | "hospitalName" | "amountNeeded"
>;

export interface DuplicateFlag {
  caseId: string;
  reasons: string[];
}

const words = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKC")
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(" ");

/** 0300-1234567, +92 300 1234567 and 923001234567 all compare equal. */
export const phoneKey = (s: string) => s.replace(/\D/g, "").slice(-10);

/**
 * Flags possible duplicates for a PERSON to check. It never rejects a case.
 */
export function findDuplicates(target: Comparable, others: Comparable[]): DuplicateFlag[] {
  const flags: DuplicateFlag[] = [];
  for (const other of others) {
    if (other.id === target.id) continue;
    const reasons: string[] = [];
    const samePatient =
      words(target.patientName) !== "" && words(target.patientName) === words(other.patientName);

    if (target.cnicHash && target.cnicHash === other.cnicHash) reasons.push("Same CNIC");
    if (phoneKey(target.phone).length === 10 && phoneKey(target.phone) === phoneKey(other.phone)) {
      reasons.push("Same phone number");
    }
    if (
      samePatient &&
      words(target.hospitalName) !== "" &&
      words(target.hospitalName) === words(other.hospitalName)
    ) {
      reasons.push("Same patient name and hospital");
    } else if (samePatient && target.amountNeeded === other.amountNeeded) {
      reasons.push("Same patient name and amount");
    }
    if (reasons.length > 0) flags.push({ caseId: other.id, reasons });
  }
  return flags;
}
