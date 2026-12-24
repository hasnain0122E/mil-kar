import { Firestore, type DocumentReference } from "@google-cloud/firestore";
import type { MealLog } from "@/core/meals";
import type { AccessLog, Case, Org, Pledge } from "@/core/types";
import type { Seed } from "./seed";
import { type Outcome, type Rule, Store } from "./store";

const COLLECTIONS = ["orgs", "cases", "pledges", "accessLogs", "mealLogs", "files"] as const;
const BATCH = 400;
const ALREADY_EXISTS = 6; // gRPC status code

/** Cloud Run signs in by itself. Elsewhere, such as Vercel, the key file's JSON is in an environment variable. */
function login() {
  const json = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!json) return {};
  let key: { project_id: string; client_email: string; private_key: string };
  try {
    key = JSON.parse(json);
  } catch {
    throw new Error("FIREBASE_SERVICE_ACCOUNT is not valid JSON"); // never show the value
  }
  return {
    projectId: key.project_id,
    credentials: { client_email: key.client_email, private_key: key.private_key },
  };
}

export class FirestoreStore extends Store {
  private db = new Firestore({ ignoreUndefinedProperties: true, ...login() });

  private doc(collection: (typeof COLLECTIONS)[number], id: string) {
    return this.db.collection(collection).doc(id);
  }
  private async read<T>(collection: (typeof COLLECTIONS)[number], id: string) {
    return ((await this.doc(collection, id).get()).data() as T | undefined) ?? null;
  }
  private async list<T>(collection: (typeof COLLECTIONS)[number], field?: string, value?: string) {
    const all = this.db.collection(collection);
    const found = await (field ? all.where(field, "==", value) : all).get();
    return found.docs.map((d) => d.data() as T);
  }
  /** False if the document already exists. */
  private async createOnce(ref: DocumentReference, data: object) {
    try {
      await ref.create(data);
      return true;
    } catch (error) {
      if ((error as { code?: number }).code === ALREADY_EXISTS) return false;
      throw error;
    }
  }

  listCases() {
    return this.list<Case>("cases");
  }
  getCase(id: string) {
    return this.read<Case>("cases", id);
  }
  async getCaseByToken(token: string) {
    return (await this.list<Case>("cases", "familyToken", token))[0] ?? null;
  }
  async createCase(c: Case) {
    await this.doc("cases", c.id).create(c);
  }
  updateCase(id: string, rule: Rule): Promise<Outcome> {
    return this.db.runTransaction(async (tx): Promise<Outcome> => {
      const ref = this.doc("cases", id);
      const c = (await tx.get(ref)).data() as Case | undefined;
      if (!c) return { ok: false, reason: "not_found", error: "Case not found" };
      const found = await tx.get(this.db.collection("pledges").where("caseId", "==", id));
      const change = rule(c, found.docs.map((d) => d.data() as Pledge));
      if (!change.ok) return change;
      // Always write the case, so two pledges at once conflict and one runs again.
      tx.set(ref, { ...c, ...change.patch });
      if (change.pledge) tx.set(this.doc("pledges", change.pledge.id), change.pledge);
      return { ok: true };
    });
  }
  listOrgs() {
    return this.list<Org>("orgs");
  }
  getOrg(id: string) {
    return this.read<Org>("orgs", id);
  }
  createOrg(org: Org) {
    return this.createOnce(this.doc("orgs", org.id), org);
  }
  async joinOrg(id: string, at: string) {
    await this.db.runTransaction(async (tx) => {
      const ref = this.doc("orgs", id);
      const org = (await tx.get(ref)).data() as Org | undefined;
      if (org && !org.joinedAt) tx.update(ref, { joinedAt: at });
    });
  }
  listPledges(caseId?: string) {
    return caseId ? this.list<Pledge>("pledges", "caseId", caseId) : this.list<Pledge>("pledges");
  }
  async addAccessLog(entry: AccessLog) {
    await this.createOnce(this.doc("accessLogs", entry.id), entry);
  }
  listAccessLogs(caseId: string) {
    return this.list<AccessLog>("accessLogs", "caseId", caseId);
  }
  listMealLogs() {
    return this.list<MealLog>("mealLogs");
  }
  async saveFile(id: string, base64: string) {
    await this.doc("files", id).set({ base64 });
  }
  async getFile(id: string) {
    return (await this.read<{ base64: string }>("files", id))?.base64 ?? null;
  }
  async reset(seed: Seed) {
    const old = await Promise.all(COLLECTIONS.map((c) => this.db.collection(c).listDocuments()));
    await this.inBatches(old.flat(), (batch, ref) => batch.delete(ref));
    const rows: [DocumentReference, object][] = [
      ...seed.cases.map((c): [DocumentReference, object] => [this.doc("cases", c.id), c]),
      ...seed.pledges.map((p): [DocumentReference, object] => [this.doc("pledges", p.id), p]),
      ...seed.accessLogs.map((l): [DocumentReference, object] => [this.doc("accessLogs", l.id), l]),
      ...seed.mealLogs.map((m, i): [DocumentReference, object] => [this.doc("mealLogs", `demo-${i}`), m]),
      // Organisations last: the host is what marks a loaded database.
      ...seed.orgs.map((o): [DocumentReference, object] => [this.doc("orgs", o.id), o]),
    ];
    await this.inBatches(rows, (batch, [ref, data]) => batch.set(ref, data));
  }
  private async inBatches<T>(items: T[], add: (batch: FirebaseFirestore.WriteBatch, item: T) => void) {
    for (let i = 0; i < items.length; i += BATCH) {
      const batch = this.db.batch();
      for (const item of items.slice(i, i + BATCH)) add(batch, item);
      await batch.commit();
    }
  }
}
