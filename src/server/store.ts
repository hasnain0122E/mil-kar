import type { MealLog } from "@/core/meals";
import { type Change, makePledge, movePledge, type Refusal } from "@/core/rules";
import type { AccessLog, Case, Org, Pledge, PledgeStatus } from "@/core/types";
import { HOST_ID, makeSeed, type Seed } from "./seed";

export type Rule = (c: Case, pledges: Pledge[]) => Change;
export type Outcome = { ok: true } | Refusal;

const NOT_FOUND: Refusal = { ok: false, reason: "not_found", error: "Case not found" };

export abstract class Store {
  abstract listCases(): Promise<Case[]>;
  abstract getCase(id: string): Promise<Case | null>;
  abstract getCaseByToken(token: string): Promise<Case | null>;
  abstract createCase(c: Case): Promise<void>;
  /** Reads the case and its pledges, applies the rule and saves, all in one transaction. */
  abstract updateCase(id: string, rule: Rule): Promise<Outcome>;

  abstract listOrgs(): Promise<Org[]>;
  abstract getOrg(id: string): Promise<Org | null>;
  /** False if the ID is already taken. */
  abstract createOrg(org: Org): Promise<boolean>;
  /** Sets joinedAt once. A second join changes nothing. */
  abstract joinOrg(id: string, at: string): Promise<void>;

  abstract listPledges(caseId?: string): Promise<Pledge[]>;
  /** Does nothing if the ID already exists. */
  abstract addAccessLog(entry: AccessLog): Promise<void>;
  abstract listAccessLogs(caseId: string): Promise<AccessLog[]>;
  abstract listMealLogs(): Promise<MealLog[]>;
  abstract saveFile(id: string, base64: string): Promise<void>;
  abstract getFile(id: string): Promise<string | null>;
  abstract reset(seed: Seed): Promise<void>;

  pledge(caseId: string, org: Org, amount: number): Promise<Outcome> {
    return this.updateCase(caseId, (c, all) => makePledge(c, all, org, amount, new Date().toISOString()));
  }

  setPledgeStatus(pledgeId: string, status: PledgeStatus): Promise<Outcome> {
    const caseId = pledgeId.split("_")[0];
    return this.updateCase(caseId, (c, all) => movePledge(c, all, pledgeId, status, new Date().toISOString()));
  }
}

const byId = <T extends { id: string }>(rows: T[]) => new Map(rows.map((r) => [r.id, r]));

/** Each method does its work without awaiting, so nothing can run in between. */
export class MemoryStore extends Store {
  private orgs = new Map<string, Org>();
  private cases = new Map<string, Case>();
  private pledges = new Map<string, Pledge>();
  private accessLogs = new Map<string, AccessLog>();
  private mealLogs: MealLog[] = [];
  private files = new Map<string, string>();

  constructor(seed: Seed) {
    super();
    this.load(seed);
  }

  private load(seed: Seed) {
    const s = structuredClone(seed);
    this.orgs = byId(s.orgs);
    this.cases = byId(s.cases);
    this.pledges = byId(s.pledges);
    this.accessLogs = byId(s.accessLogs);
    this.mealLogs = s.mealLogs;
    this.files = new Map();
  }

  async listCases() {
    return structuredClone([...this.cases.values()]);
  }
  async getCase(id: string) {
    return structuredClone(this.cases.get(id) ?? null);
  }
  async getCaseByToken(token: string) {
    return structuredClone([...this.cases.values()].find((c) => c.familyToken === token) ?? null);
  }
  async createCase(c: Case) {
    this.cases.set(c.id, structuredClone(c));
  }
  async updateCase(id: string, rule: Rule): Promise<Outcome> {
    const c = this.cases.get(id);
    if (!c) return NOT_FOUND;
    const change = rule(
      structuredClone(c),
      structuredClone([...this.pledges.values()].filter((p) => p.caseId === id)),
    );
    if (!change.ok) return change;
    this.cases.set(id, { ...c, ...change.patch });
    if (change.pledge) this.pledges.set(change.pledge.id, change.pledge);
    return { ok: true };
  }
  async listOrgs() {
    return structuredClone([...this.orgs.values()]);
  }
  async getOrg(id: string) {
    return structuredClone(this.orgs.get(id) ?? null);
  }
  async createOrg(org: Org) {
    if (this.orgs.has(org.id)) return false;
    this.orgs.set(org.id, structuredClone(org));
    return true;
  }
  async joinOrg(id: string, at: string) {
    const org = this.orgs.get(id);
    if (org) org.joinedAt ??= at;
  }
  async listPledges(caseId?: string) {
    return structuredClone([...this.pledges.values()].filter((p) => !caseId || p.caseId === caseId));
  }
  async addAccessLog(entry: AccessLog) {
    if (!this.accessLogs.has(entry.id)) this.accessLogs.set(entry.id, { ...entry });
  }
  async listAccessLogs(caseId: string) {
    return structuredClone([...this.accessLogs.values()].filter((l) => l.caseId === caseId));
  }
  async listMealLogs() {
    return structuredClone(this.mealLogs);
  }
  async saveFile(id: string, base64: string) {
    this.files.set(id, base64);
  }
  async getFile(id: string) {
    return this.files.get(id) ?? null;
  }
  async reset(seed: Seed) {
    this.load(seed);
  }
}

async function openStore(): Promise<Store> {
  if (process.env.STORE !== "firestore") return new MemoryStore(makeSeed());
  const { FirestoreStore } = await import("./firestore-store");
  const store = new FirestoreStore();
  if (!(await store.getOrg(HOST_ID))) await store.reset(makeSeed());
  return store;
}

const shared = globalThis as typeof globalThis & { milKarStore?: Promise<Store> };

export function getStore() {
  shared.milKarStore ??= openStore().catch((error) => {
    shared.milKarStore = undefined; // try again on the next request
    throw error;
  });
  return shared.milKarStore;
}
