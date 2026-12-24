import { z } from "zod";
import type { RefusalReason } from "@/core/rules";
import { HOST_ID } from "./seed";
import { currentSession } from "./session";
import { getStore, type Outcome } from "./store";

export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly extra: object = {},
  ) {
    super(message);
  }
}

export const json = (data: object, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Turns thrown errors into `{ error }`. Logs where a crash happened, never the data in it. */
export function route<Args extends unknown[]>(handle: (...args: Args) => Promise<Response>) {
  return async (...args: Args) => {
    try {
      return await handle(...args);
    } catch (error) {
      if (error instanceof HttpError) return json({ error: error.message, ...error.extra }, error.status);
      const e = error as { name?: string; code?: unknown; stack?: string };
      const where = e.stack?.split("\n").filter((l) => l.trim().startsWith("at ")).slice(0, 5).join("\n");
      console.error("Request failed:", e.name, e.code ?? "", `\n${where ?? ""}`);
      return json({ error: "Something went wrong. Please try again" }, 500);
    }
  };
}

const MAX_JSON_BYTES = 1_000_000;

export async function readJson<T extends z.ZodType>(req: Request, schema: T): Promise<z.infer<T>> {
  if (Number(req.headers.get("content-length")) > MAX_JSON_BYTES) throw new HttpError(413, "Too large");
  const body = await req.json().catch(() => {
    throw new HttpError(400, "Send valid JSON");
  });
  return check(schema, body);
}

export function check<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new HttpError(400, [issue.path.join("."), issue.message].filter(Boolean).join(": "));
}

export const Id = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,120}$/, "Not a valid ID");
export const Rupees = z.number().int("Use whole rupees").positive().max(100_000_000);

export async function pathId(ctx: { params: Promise<{ id: string }> }) {
  return check(Id, (await ctx.params).id);
}

const STATUS: Record<RefusalReason, number> = {
  not_found: 404,
  no_consent: 403,
  bad_amount: 400,
  not_open: 409,
  not_allowed: 409,
  call_needed: 409,
  too_much: 409,
  below_pledged: 409,
  locked: 409,
};

export function mustSucceed(outcome: Outcome) {
  if (outcome.ok) return;
  const { reason, error, remaining } = outcome;
  throw new HttpError(STATUS[reason], error, { reason, remaining });
}

export async function requireStaff() {
  if ((await currentSession())?.role !== "staff") throw new HttpError(401, "Please log in");
  const store = await getStore();
  const host = await store.getOrg(HOST_ID);
  if (!host) throw new HttpError(503, "Demo data is loading. Please try again");
  return { store, host };
}

export async function requirePartner() {
  const session = await currentSession();
  if (session?.role !== "partner") throw new HttpError(401, "Please join first");
  const store = await getStore();
  const org = await store.getOrg(session.orgId);
  if (!org?.joinedAt) throw new HttpError(401, "Please join again");
  return { store, org };
}
