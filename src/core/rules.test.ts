import { describe, expect, it } from "vitest";
import {
  accessLogId,
  type Change,
  decide,
  editCase,
  makePledge,
  movePledge,
  setSharing,
} from "./rules";
import { suggestForCase } from "./split";
import type { Case, Org, Pledge, PledgeStatus } from "./types";

const NOW = "2026-12-25T01:00:00.000Z";

const open: Case = {
  id: "c1",
  familyToken: "t",
  needType: "medical",
  status: "verified",
  sharing: "gap",
  consentGap: true,
  consentFull: false,
  applicantName: "A",
  phone: "0300-0000000",
  cnicHash: null,
  patientName: "P",
  hospitalName: "H",
  area: "",
  amountNeeded: 1000,
  neededBy: null,
  summaryEn: "",
  summaryUr: "",
  publicHeadline: "Child surgery",
  hospitalCallConfirmed: true,
  estimateFileId: null,
  createdAt: "2026-12-24T00:00:00.000Z",
  verifiedAt: NOW,
  fundedAt: null,
};
const org = (id: string, joined = true, maxPerCase = 500): Org => ({
  id,
  name: id.toUpperCase(),
  kind: id === "host" ? "host" : "partner",
  maxPerCase,
  supports: ["medical"],
  joinedAt: joined ? NOW : null,
  createdAt: NOW,
});
const pledge = (orgId: string, amount: number, status: PledgeStatus = "pledged"): Pledge => ({
  id: `c1_${orgId}`,
  caseId: "c1",
  orgId,
  orgName: orgId,
  amount,
  status,
  createdAt: "2026-12-24T12:00:00.000Z",
});
const refused = (reason: string, remaining?: number) =>
  expect.objectContaining({ ok: false, reason, ...(remaining === undefined ? {} : { remaining }) });
const patchOf = (c: Change) => (c.ok ? c.patch : c);

describe("split (decision 3)", () => {
  it("shares the remaining gap between joined organisations that have not pledged", () => {
    const orgs = [org("host"), org("b"), org("c", false), org("d")];
    const s = suggestForCase({ ...open, amountNeeded: 900 }, [pledge("b", 300)], orgs);
    expect(s.shares.map((x) => x.orgId).sort()).toEqual(["d", "host"]);
    expect(s.covered).toBe(600);
    expect(s.shortfall).toBe(0);
  });

  it("suggests nothing once funded", () => {
    expect(suggestForCase(open, [pledge("b", 1000)], [org("host")]).shares).toEqual([]);
  });
});

describe("pledging (decision 4)", () => {
  it("refuses more than the gap and says what is left", () => {
    expect(makePledge(open, [pledge("b", 700)], org("c"), 301, NOW)).toEqual(refused("too_much", 300));
  });

  it("refuses anything but whole rupees above 0", () => {
    for (const n of [0, -5, 1.5, NaN]) {
      expect(makePledge(open, [], org("b"), n, NOW)).toEqual(refused("bad_amount"));
    }
  });

  it("replaces the same organisation's pledge and keeps its place", () => {
    const r = makePledge(open, [pledge("b", 700)], org("b"), 900, NOW);
    expect(r).toMatchObject({ ok: true, pledge: { id: "c1_b", amount: 900, createdAt: pledge("b", 1).createdAt } });
    expect(patchOf(r)).toEqual({ status: "verified", fundedAt: null });
  });

  it("sets funded at 0 and reopens when a pledge goes down", () => {
    expect(patchOf(makePledge(open, [pledge("b", 700)], org("c"), 300, NOW))).toEqual({
      status: "funded",
      fundedAt: NOW,
    });
    const funded: Case = { ...open, status: "funded", fundedAt: NOW };
    expect(patchOf(makePledge(funded, [pledge("b", 1000)], org("b"), 400, NOW))).toEqual({
      status: "verified",
      fundedAt: null,
    });
  });

  it("locks a paid pledge", () => {
    for (const s of ["paid_to_hospital", "hospital_confirmed"] as const) {
      expect(makePledge(open, [pledge("b", 100, s)], org("b"), 200, NOW)).toEqual(refused("locked"));
    }
  });

  it("does not block a pledge above the organisation's own limit", () => {
    expect(makePledge(open, [], org("b", true, 10), 1000, NOW).ok).toBe(true);
  });

  it("hides unshared cases from partners but not from the host", () => {
    const secret: Case = { ...open, sharing: "private" };
    expect(makePledge(secret, [], org("b"), 1, NOW)).toEqual(refused("not_found"));
    expect(makePledge(secret, [], org("host"), 1, NOW).ok).toBe(true);
  });

  it("refuses cases that are not open", () => {
    for (const status of ["submitted", "rejected", "closed"] as const) {
      expect(makePledge({ ...open, status }, [], org("host"), 1, NOW)).toEqual(refused("not_open"));
    }
  });
});

describe("editing the amount (decision 5)", () => {
  const pledges = [pledge("b", 600)];

  it("refuses a value below the pledged total", () => {
    expect(editCase(open, pledges, { amountNeeded: 599 }, NOW)).toEqual(refused("below_pledged"));
  });

  it("works out funded and verified again", () => {
    expect(patchOf(editCase(open, pledges, { amountNeeded: 600 }, NOW))).toEqual({
      amountNeeded: 600,
      status: "funded",
      fundedAt: NOW,
    });
    const funded: Case = { ...open, amountNeeded: 600, status: "funded", fundedAt: NOW };
    expect(patchOf(editCase(funded, pledges, { amountNeeded: 800 }, NOW))).toMatchObject({
      status: "verified",
      fundedAt: null,
    });
  });

  it("never changes the status of submitted, rejected or closed cases", () => {
    for (const status of ["submitted", "rejected", "closed"] as const) {
      expect(patchOf(editCase({ ...open, status }, [], { amountNeeded: 5000 }, NOW))).toEqual({
        amountNeeded: 5000,
      });
    }
  });

  it("cannot remove the hospital call from a verified medical case", () => {
    expect(editCase(open, [], { hospitalCallConfirmed: false }, NOW)).toEqual(refused("call_needed"));
    const ration: Case = { ...open, needType: "ration", hospitalCallConfirmed: false };
    expect(editCase(ration, [], { needType: "medical" }, NOW)).toEqual(refused("call_needed"));
  });
});

describe("access log ID (decision 6)", () => {
  const t = Date.parse("2026-12-25T01:00:00Z");
  it("is the same within a window and differs by window, case and organisation", () => {
    expect(accessLogId("c1", "b", t)).toBe(accessLogId("c1", "b", t + 599_999));
    const ids = [
      accessLogId("c1", "b", t),
      accessLogId("c1", "b", t + 600_000),
      accessLogId("c2", "b", t),
      accessLogId("c1", "c", t),
    ];
    expect(new Set(ids).size).toBe(4);
  });
});

describe("closing (decision 7)", () => {
  const funded: Case = { ...open, status: "funded", fundedAt: NOW };

  it("closes when the last pledge of a funded case is confirmed", () => {
    const ps = [pledge("b", 400, "hospital_confirmed"), pledge("c", 600, "paid_to_hospital")];
    expect(patchOf(movePledge(funded, ps, "c1_c", "hospital_confirmed", NOW))).toEqual({
      status: "closed",
      fundedAt: NOW,
    });
  });

  it("stays funded while another pledge is not confirmed", () => {
    const ps = [pledge("b", 400), pledge("c", 600, "paid_to_hospital")];
    expect(patchOf(movePledge(funded, ps, "c1_c", "hospital_confirmed", NOW))).toMatchObject({ status: "funded" });
  });

  it("does not close a case that still has a gap", () => {
    const ps = [pledge("c", 600, "paid_to_hospital")];
    expect(patchOf(movePledge(open, ps, "c1_c", "hospital_confirmed", NOW))).toMatchObject({ status: "verified" });
  });

  it("moves one step forward only", () => {
    expect(movePledge(funded, [pledge("b", 1)], "c1_b", "hospital_confirmed", NOW)).toEqual(refused("not_allowed"));
    expect(movePledge(funded, [pledge("b", 1, "paid_to_hospital")], "c1_b", "pledged", NOW)).toEqual(refused("not_allowed"));
  });
});

describe("verify and share", () => {
  it("needs the hospital call for medical cases only", () => {
    const c: Case = { ...open, status: "submitted", hospitalCallConfirmed: false };
    expect(decide(c, "verify", NOW)).toEqual(refused("call_needed"));
    expect(decide({ ...c, needType: "ration" }, "verify", NOW).ok).toBe(true);
    expect(decide(open, "reject", NOW)).toEqual(refused("not_allowed"));
  });

  it("refuses a level the family did not agree to", () => {
    expect(setSharing(open, "full")).toEqual(refused("no_consent"));
    expect(setSharing({ ...open, consentGap: false, consentFull: true }, "full")).toEqual(refused("no_consent"));
    expect(setSharing({ ...open, consentGap: false }, "gap")).toEqual(refused("no_consent"));
    expect(setSharing({ ...open, consentFull: true }, "full").ok).toBe(true);
    expect(setSharing({ ...open, status: "submitted" }, "gap")).toEqual(refused("not_open"));
  });
});
