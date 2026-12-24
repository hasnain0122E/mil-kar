import { rupees } from "@/core/rules";
import type { Case, DraftCase, NeedType } from "@/core/types";

/** What people type. Everything is text until it is sent. */
export interface CaseForm {
  needType: NeedType | "";
  applicantName: string;
  phone: string;
  cnic: string;
  patientName: string;
  hospitalName: string;
  area: string;
  amountNeeded: string;
  neededBy: string;
  summaryUr: string;
  summaryEn: string;
  publicHeadline: string;
}

export const EMPTY_FORM: CaseForm = {
  needType: "",
  applicantName: "",
  phone: "",
  cnic: "",
  patientName: "",
  hospitalName: "",
  area: "",
  amountNeeded: "",
  neededBy: "",
  summaryUr: "",
  summaryEn: "",
  publicHeadline: "",
};

/** Urdu and Arabic digits become 0-9. */
const latinDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06f0)).replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660));

/** NaN unless it is a plain whole number. Commas and spaces are fine. */
export function parseRupees(s: string) {
  const clean = latinDigits(s).replace(/[,،٬\s]/g, "");
  return /^\d{1,9}$/.test(clean) ? Number(clean) : NaN;
}

/** Keeps what the person already typed wherever the draft has nothing. */
export function mergeDraft(form: CaseForm, d: DraftCase): CaseForm {
  const line = (s: string | null, old: string) => s?.slice(0, 200) || old;
  return {
    ...form,
    needType: d.needType ?? form.needType,
    applicantName: line(d.applicantName, form.applicantName),
    patientName: line(d.patientName, form.patientName),
    hospitalName: line(d.hospitalName, form.hospitalName),
    area: line(d.area, form.area),
    amountNeeded: d.amountNeeded && d.amountNeeded > 0 ? String(Math.round(d.amountNeeded)) : form.amountNeeded,
    neededBy: d.neededBy && /^\d{4}-\d{2}-\d{2}$/.test(d.neededBy) ? d.neededBy : form.neededBy,
    summaryUr: d.summaryUr?.slice(0, 2000) || form.summaryUr,
    summaryEn: d.summaryEn?.slice(0, 2000) || form.summaryEn,
    publicHeadline: line(d.publicHeadline, form.publicHeadline),
  };
}

/** Typed text goes into the summary in its own language, so it is never lost. */
export function withTypedText(form: CaseForm, text: string): CaseForm {
  const story = text.trim().slice(0, 2000);
  if (!story) return form;
  const field = /[\u0600-\u06ff]/.test(story) ? "summaryUr" : "summaryEn";
  return form[field] ? form : { ...form, [field]: story };
}

export const fromCase = (c: Omit<Case, "familyToken" | "cnicHash" | "estimateFileId">): CaseForm => ({
  needType: c.needType,
  applicantName: c.applicantName,
  phone: c.phone,
  cnic: "",
  patientName: c.patientName,
  hospitalName: c.hospitalName,
  area: c.area,
  amountNeeded: String(c.amountNeeded),
  neededBy: c.neededBy ?? "",
  summaryUr: c.summaryUr,
  summaryEn: c.summaryEn,
  publicHeadline: c.publicHeadline,
});

export type FormErrors = Partial<Record<keyof CaseForm, string>>;

export function findErrors(f: CaseForm): FormErrors {
  const errors: FormErrors = {};
  if (!f.needType) errors.needType = "Choose one · ایک چنیں";
  if (!f.applicantName.trim()) errors.applicantName = "Name is needed · نام لکھیں";
  const phone = latinDigits(f.phone).replace(/\D/g, "").length;
  if (phone < 10 || phone > 15) errors.phone = "Enter a full phone number · پورا فون نمبر لکھیں";
  if (f.cnic.trim() && !/^\d{13}$/.test(latinDigits(f.cnic).replace(/[\s-]/g, ""))) {
    errors.cnic = "CNIC has 13 digits · شناختی کارڈ میں 13 ہندسے ہوتے ہیں";
  }
  const amount = parseRupees(f.amountNeeded);
  if (!(amount > 0 && amount <= 100_000_000)) errors.amountNeeded = `Enter whole rupees, such as ${rupees(350000)} · رقم لکھیں`;
  return errors;
}

/** The shape the server expects. Patient and hospital are only for medical cases. */
export function toPayload(f: CaseForm) {
  const medical = f.needType === "medical";
  return {
    needType: f.needType,
    applicantName: f.applicantName.trim(),
    phone: latinDigits(f.phone).trim(),
    cnic: latinDigits(f.cnic).trim() || null,
    patientName: medical ? f.patientName.trim() : "",
    hospitalName: medical ? f.hospitalName.trim() : "",
    area: f.area.trim(),
    amountNeeded: parseRupees(f.amountNeeded),
    neededBy: f.neededBy || null,
    summaryUr: f.summaryUr.trim(),
    summaryEn: f.summaryEn.trim(),
    publicHeadline: f.publicHeadline.trim(),
  };
}
