import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { z } from "zod";

const COOKIE = "mk_session";
const HOURS_12 = 12 * 60 * 60;

const Session = z.object({
  role: z.enum(["staff", "partner"]),
  orgId: z.string(),
  exp: z.number(), // ms since 1970
});
export type Session = z.infer<typeof Session>;

function hmac(text: string) {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set");
  return createHmac("sha256", secret).update(text).digest();
}

export function signSession(session: Session) {
  const body = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${body}.${hmac(body).toString("base64url")}`;
}

export function readSession(value: string | undefined, now = Date.now()): Session | null {
  const [body, signature, extra] = (value ?? "").split(".");
  if (!body || !signature || extra !== undefined) return null;
  const given = Buffer.from(signature, "base64url");
  const wanted = hmac(body);
  if (given.length !== wanted.length || !timingSafeEqual(given, wanted)) return null;
  const session = Session.safeParse(JSON.parse(Buffer.from(body, "base64url").toString()));
  return session.success && session.data.exp > now ? session.data : null;
}

export async function startSession(role: Session["role"], orgId: string) {
  const value = signSession({ role, orgId, exp: Date.now() + HOURS_12 * 1000 });
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: HOURS_12,
    path: "/",
  });
}

export const currentSession = async () => readSession((await cookies()).get(COOKIE)?.value);

export function pinMatches(pin: string) {
  const real = process.env.STAFF_PIN;
  if (!real) return false;
  const digest = (s: string) => createHash("sha256").update(s).digest();
  return timingSafeEqual(digest(pin), digest(real));
}

export const newFamilyToken = () => randomBytes(24).toString("base64url");

/** Returns null unless there are exactly 13 digits. The raw number is never kept. */
export function hashCnic(cnic: string) {
  const digits = cnic.replace(/[\s-]/g, "");
  return /^\d{13}$/.test(digits) ? hmac(digits).toString("hex") : null;
}
