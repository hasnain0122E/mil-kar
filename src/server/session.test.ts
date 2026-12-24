import { describe, expect, it } from "vitest";
import { hashCnic, readSession, signSession } from "./session";

process.env.SESSION_SECRET = "test-only";

describe("session", () => {
  const session = { role: "partner" as const, orgId: "demo-b", exp: 2000 };

  it("reads its own cookie until it expires", () => {
    expect(readSession(signSession(session), 1000)).toEqual(session);
    expect(readSession(signSession(session), 2000)).toBeNull();
  });

  it("refuses an edited, unsigned or empty cookie", () => {
    const [, signature] = signSession(session).split(".");
    const staff = Buffer.from(JSON.stringify({ ...session, role: "staff" })).toString("base64url");
    for (const bad of [`${staff}.${signature}`, `${staff}.`, staff, "a.b", "", undefined]) {
      expect(readSession(bad, 1000)).toBeNull();
    }
  });

  it("hashes only 13 digits and never returns them", () => {
    expect(hashCnic("42101-0000000-1")).toBe(hashCnic("4210100000001"));
    expect(hashCnic("42101-0000000-1")).not.toContain("4210100000001");
    expect(hashCnic("4210100000")).toBeNull();
  });
});
