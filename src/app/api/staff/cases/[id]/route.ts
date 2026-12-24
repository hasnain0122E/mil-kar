import { z } from "zod";
import { findDuplicates } from "@/core/duplicates";
import { editCase } from "@/core/rules";
import { suggestForCase } from "@/core/split";
import type { Case, Pledge } from "@/core/types";
import { partnerView, segmentsOf } from "@/core/visibility";
import { caseFields, cnicToHash } from "@/server/fields";
import { aboutMe } from "@/server/partner";
import { HttpError, json, mustSucceed, pathId, readJson, requireStaff, route } from "@/server/http";

type Ctx = RouteContext<"/api/staff/cases/[id]">;

/** Exactly what partners would see at each level. Null where the family did not agree. */
function previews(c: Case, pledges: Pledge[]) {
  const verified = { ...c, status: "verified" as const };
  const gap = partnerView({ ...verified, sharing: "gap" }, pledges, "");
  // The full level opens after a pledge, so look through the eyes of a partner that made one.
  const pledger: Pledge = { id: "", caseId: c.id, orgId: "preview", orgName: "", amount: 1, status: "pledged", createdAt: "" };
  const full = partnerView({ ...verified, sharing: "full" }, [...pledges, pledger], "preview");
  return { gap, full: gap && full?.level === "full" ? { ...full, ...gap, level: "full" } : null };
}

export const GET = route(async (req: Request, ctx: Ctx) => {
  const { store, host } = await requireStaff();
  const id = await pathId(ctx);
  const withPhoto = new URL(req.url).searchParams.get("photo") !== "0";
  const [cases, pledges, orgs, logs] = await Promise.all([
    store.listCases(),
    store.listPledges(id),
    store.listOrgs(),
    store.listAccessLogs(id),
  ]);
  const c = cases.find((x) => x.id === id);
  if (!c) throw new HttpError(404, "Case not found");

  const { familyToken: _token, cnicHash, estimateFileId, ...details } = c;
  void _token;
  return json({
    case: { ...details, hasCnic: cnicHash !== null, hasPhoto: estimateFileId !== null },
    ...(withPhoto ? { photo: estimateFileId ? await store.getFile(estimateFileId) : null } : {}),
    duplicates: findDuplicates(c, cases).map((d) => {
      const other = cases.find((x) => x.id === d.caseId)!;
      return { ...d, applicantName: other.applicantName, patientName: other.patientName, status: other.status };
    }),
    pledges: pledges.sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    segments: segmentsOf(pledges),
    me: { id: host.id, ...aboutMe(host) },
    split: suggestForCase(c, pledges, orgs),
    previews: previews(c, pledges),
    accessLogs: logs.sort((a, b) => b.at.localeCompare(a.at)),
  });
});

const Edit = z.strictObject({ ...caseFields, hospitalCallConfirmed: z.boolean() }).partial();

export const PATCH = route(async (req: Request, ctx: Ctx) => {
  const { store } = await requireStaff();
  const id = await pathId(ctx);
  const { cnic, ...fields } = await readJson(req, Edit);
  const edit = cnic === undefined ? fields : { ...fields, cnicHash: cnicToHash(cnic) };
  mustSucceed(await store.updateCase(id, (c, all) => editCase(c, all, edit, new Date().toISOString())));
  return json({ ok: true });
});
