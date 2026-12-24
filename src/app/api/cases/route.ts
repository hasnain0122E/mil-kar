import { randomUUID } from "node:crypto";
import { z } from "zod";
import type { NeedType } from "@/core/types";
import { caseFields, cnicToHash } from "@/server/fields";
import { json, readJson, route } from "@/server/http";
import { newFamilyToken } from "@/server/session";
import { getStore } from "@/server/store";

const HEADLINE: Record<NeedType, string> = {
  medical: "Medical treatment",
  ration: "Ration for a family",
  food: "Food for a family",
};

const NewCase = z
  .strictObject({
    needType: caseFields.needType,
    applicantName: caseFields.applicantName,
    phone: caseFields.phone,
    amountNeeded: caseFields.amountNeeded,
    cnic: caseFields.cnic.default(null),
    patientName: caseFields.patientName.default(""),
    hospitalName: caseFields.hospitalName.default(""),
    area: caseFields.area.default(""),
    neededBy: caseFields.neededBy.default(null),
    summaryEn: caseFields.summaryEn.default(""),
    summaryUr: caseFields.summaryUr.default(""),
    publicHeadline: caseFields.publicHeadline.default(""),
    /** JPEG as base64, already shrunk in the browser. */
    photo: z
      .string()
      .max(700_000, "The photo is too large")
      .regex(/^\/9j\/[A-Za-z0-9+/]+={0,2}$/, "The photo must be a JPEG")
      .nullable()
      .default(null),
    consentGap: z.boolean(),
    consentFull: z.boolean(),
  })
  .refine((c) => c.consentGap || !c.consentFull, "Sharing the full case also needs consent to share the need");

export const POST = route(async (req: Request) => {
  const { cnic, photo, ...fields } = await readJson(req, NewCase);
  const cnicHash = cnicToHash(cnic);
  const store = await getStore();
  const estimateFileId = photo ? randomUUID() : null;
  if (photo && estimateFileId) await store.saveFile(estimateFileId, photo);

  const familyToken = newFamilyToken();
  await store.createCase({
    ...fields,
    id: randomUUID(),
    familyToken,
    status: "submitted",
    sharing: "private",
    cnicHash,
    publicHeadline: fields.publicHeadline || HEADLINE[fields.needType],
    hospitalCallConfirmed: false,
    estimateFileId,
    createdAt: new Date().toISOString(),
    verifiedAt: null,
    fundedAt: null,
  });
  return json({ token: familyToken }, 201);
});
