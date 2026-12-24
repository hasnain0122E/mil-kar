import { beforeEach, describe, expect, it } from "vitest";
import { accessLogId, editCase } from "@/core/rules";
import { totalPledged } from "@/core/visibility";
import { FirestoreStore } from "./firestore-store";
import { makeSeed } from "./seed";
import { MemoryStore, type Store } from "./store";

process.env.SESSION_SECRET ??= "test-only";

// The same tests run on Firestore when an emulator is available.
const stores: [string, () => Store][] = [["memory", () => new MemoryStore(makeSeed())]];
if (process.env.FIRESTORE_EMULATOR_HOST) stores.push(["firestore", () => new FirestoreStore()]);

describe.each(stores)("%s store", (_name, open) => {
  let store: Store;
  beforeEach(async () => {
    store = open();
    await store.reset(makeSeed());
  });
  const org = async (id: string) => (await store.getOrg(id))!;

  it("keeps two pledges at the same moment within the total", async () => {
    const results = await Promise.all([
      store.pledge("demo-1", await org("demo-b"), 200000),
      store.pledge("demo-1", await org("demo-c"), 200000),
    ]);
    expect(results.filter((r) => r.ok)).toHaveLength(1);
    expect(results.find((r) => !r.ok)).toMatchObject({ reason: "too_much", remaining: 150000 });
    expect(totalPledged(await store.listPledges("demo-1"))).toBe(200000);
  });

  it("replaces a pledge, then funds, locks and closes the case", async () => {
    await store.pledge("demo-1", await org("demo-b"), 100000);
    await store.pledge("demo-1", await org("demo-b"), 350000);
    expect(await store.listPledges("demo-1")).toHaveLength(1);
    expect((await store.getCase("demo-1"))?.status).toBe("funded");

    expect(await store.setPledgeStatus("demo-1_demo-b", "paid_to_hospital")).toEqual({ ok: true });
    expect(await store.pledge("demo-1", await org("demo-b"), 1)).toMatchObject({ reason: "locked" });
    await store.setPledgeStatus("demo-1_demo-b", "hospital_confirmed");
    expect((await store.getCase("demo-1"))?.status).toBe("closed");
  });

  it("saves nothing when an edit is refused, even at the same moment as a pledge", async () => {
    await Promise.all([
      store.pledge("demo-1", await org("demo-b"), 300000),
      store.updateCase("demo-1", (c, p) => editCase(c, p, { amountNeeded: 200000 }, "now")),
    ]);
    const c = (await store.getCase("demo-1"))!;
    expect(totalPledged(await store.listPledges("demo-1"))).toBeLessThanOrEqual(c.amountNeeded);
  });

  it("writes one access log for many views", async () => {
    const id = accessLogId("demo-1", "demo-b", Date.now());
    for (const at of ["first", "second", "third"]) {
      await store.addAccessLog({ id, caseId: "demo-1", actor: "Demo Welfare B", action: "x", at });
    }
    expect((await store.listAccessLogs("demo-1")).map((l) => l.at)).toEqual(["first"]);
  });

  it("joins once and never creates the same organisation twice", async () => {
    await store.joinOrg("demo-b", "first");
    await store.joinOrg("demo-b", "second");
    const b = await org("demo-b");
    expect(b.joinedAt).toBe("first");
    expect(await store.createOrg(b)).toBe(false);
    expect(await store.listOrgs()).toHaveLength(4);
  });
});
