import { createHash } from "node:crypto";
import { z } from "zod";
import { HttpError, json, readJson, route, Rupees } from "@/server/http";
import { ONE_TAP_ORG_IDS } from "@/server/seed";
import { startSession } from "@/server/session";
import { getStore } from "@/server/store";

const Join = z.union([
  z.strictObject({ orgId: z.enum(ONE_TAP_ORG_IDS) }),
  z.strictObject({ name: z.string().trim().min(2).max(60), maxPerCase: Rupees }),
]);

const nameKey = (name: string) => name.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();

export const GET = route(async () => {
  const orgs = await (await getStore()).listOrgs();
  return json({
    orgs: orgs
      .filter((o) => ONE_TAP_ORG_IDS.includes(o.id))
      .map((o) => ({ id: o.id, name: o.name }))
      .sort((a, b) => a.name.localeCompare(b.name)),
  });
});

export const POST = route(async (req: Request) => {
  const join = await readJson(req, Join);
  const store = await getStore();
  const now = new Date().toISOString();

  if ("orgId" in join) {
    await store.joinOrg(join.orgId, now);
    await startSession("partner", join.orgId);
    return json({ ok: true });
  }

  const key = nameKey(join.name);
  const taken = new HttpError(409, "This name is already taken. Please choose another");
  if ((await store.listOrgs()).some((o) => nameKey(o.name) === key)) throw taken;
  // The ID comes from the name, so two people adding the same name at once cannot both succeed.
  const id = `org-${createHash("sha256").update(key).digest("hex").slice(0, 20)}`;
  const created = await store.createOrg({
    id,
    name: join.name,
    kind: "partner",
    maxPerCase: join.maxPerCase,
    supports: ["medical", "ration", "food"],
    joinedAt: now,
    createdAt: now,
  });
  if (!created) throw taken;
  await startSession("partner", id);
  return json({ ok: true }, 201);
});
