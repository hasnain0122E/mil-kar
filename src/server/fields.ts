import { z } from "zod";
import { NeedType } from "@/core/types";
import { HttpError, Rupees } from "./http";
import { hashCnic } from "./session";

const line = z.string().trim().max(200);
const paragraph = z.string().trim().max(2000);

/** Fields a family can send and a caseworker can correct. */
export const caseFields = {
  needType: NeedType,
  applicantName: line.min(1, "Name is needed"),
  phone: line.refine((s) => {
    const digits = s.replace(/\D/g, "").length;
    return digits >= 10 && digits <= 15;
  }, "Enter a full phone number"),
  cnic: line.nullable(),
  patientName: line,
  hospitalName: line,
  area: line,
  amountNeeded: Rupees,
  neededBy: z.iso.date().nullable(),
  summaryEn: paragraph,
  summaryUr: paragraph,
  publicHeadline: line,
};

/** Blank means no CNIC. Anything else must be 13 digits. */
export function cnicToHash(cnic: string | null | undefined) {
  if (!cnic) return null;
  const hash = hashCnic(cnic);
  if (!hash) throw new HttpError(400, "CNIC must have 13 digits");
  return hash;
}
