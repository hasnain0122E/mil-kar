import { describe, expect, it } from "vitest";
import { findDuplicates, phoneKey } from "./duplicates";
import { forecastMeals } from "./meals";
import { suggestSplit } from "./split";
import type { Case, NeedType, Pledge } from "./types";
import { partnerView } from "./visibility";

const org = (id: string, maxPerCase: number, supports: NeedType[] = ["medical"]) => ({
  id,
  name: id.toUpperCase(),
  maxPerCase,
  supports,
});

const base: Case = {
  id: "c1",
  familyToken: "SECRET-TOKEN",
  needType: "medical",
  status: "verified",
  sharing: "gap",
  consentGap: true,
  consentFull: true,
  applicantName: "SECRET-APPLICANT",
  phone: "0300-1234567",
  cnicHash: "SECRET-HASH",
  patientName: "Demo Patient",
  hospitalName: "Demo Hospital",
  area: "SECRET-AREA",
  amountNeeded: 350000,
  neededBy: "2027-01-03",
  summaryEn: "summary",
  summaryUr: "خلاصہ",
  publicHeadline: "Child surgery",
  hospitalCallConfirmed: true,
  estimateFileId: "SECRET-FILE",
  createdAt: "2026-12-25T00:00:00Z",
  verifiedAt: "2026-12-25T00:10:00Z",
  fundedAt: null,
};

const pledge = (orgId: string, amount: number): Pledge => ({
  id: `c1_${orgId}`,
  caseId: "c1",
  orgId,
  orgName: orgId,
  amount,
  status: "pledged",
  createdAt: "2026-12-25T00:20:00Z",
});

describe("suggestSplit", () => {
  const four = [org("a", 150000), org("b", 100000), org("c", 60000), org("d", 40000)];

  it("covers the Rs 3.5 lakh demo case exactly", () => {
    const s = suggestSplit(350000, "medical", four);
    expect(s.shares.map((x) => x.amount)).toEqual([150000, 100000, 60000, 40000]);
    expect(s.shortfall).toBe(0);
  });

  it("reports the shortfall when limits are too small", () => {
    const s = suggestSplit(500000, "medical", four);
    expect(s.covered).toBe(350000);
    expect(s.shortfall).toBe(150000);
  });

  it("always adds up and never breaks a limit", () => {
    for (const gap of [1, 499, 777, 12345, 99999, 200001, 349999]) {
      const s = suggestSplit(gap, "medical", four);
      expect(s.shares.reduce((n, x) => n + x.amount, 0)).toBe(gap);
      for (const x of s.shares) {
        expect(x.amount).toBeLessThanOrEqual(four.find((o) => o.id === x.orgId)!.maxPerCase);
      }
    }
  });

  it("skips organisations that do not support the need", () => {
    const s = suggestSplit(1000, "ration", four);
    expect(s).toEqual({ shares: [], covered: 0, shortfall: 1000 });
  });
});

describe("findDuplicates", () => {
  it("normalises Pakistani phone numbers", () => {
    expect(phoneKey("+92 300 1234567")).toBe(phoneKey("0300-1234567"));
  });

  it("flags the same patient and hospital whatever the word order", () => {
    const other = { ...base, id: "c2", phone: "0311-0000000", cnicHash: null, patientName: "patient DEMO" };
    expect(findDuplicates(base, [other])).toEqual([
      { caseId: "c2", reasons: ["Same patient name and hospital"] },
    ]);
  });

  it("does not flag itself, blanks or a different family", () => {
    const blank = { ...base, id: "c3", phone: "", cnicHash: null, patientName: "", hospitalName: "" };
    expect(findDuplicates(base, [base, blank])).toEqual([]);
    expect(findDuplicates(blank, [{ ...blank, id: "c4" }])).toEqual([]);
  });

  it("keeps different Urdu names apart", () => {
    const a = { ...base, id: "u1", phone: "", cnicHash: null, patientName: "علی" };
    const b = { ...a, id: "u2", patientName: "عائشہ" };
    expect(findDuplicates(a, [b])).toEqual([]);
  });
});

describe("partnerView", () => {
  it("shows nothing when private, unverified or without consent", () => {
    expect(partnerView({ ...base, sharing: "private" }, [], "a")).toBeNull();
    expect(partnerView({ ...base, status: "submitted" }, [], "a")).toBeNull();
    expect(partnerView({ ...base, consentGap: false }, [], "a")).toBeNull();
  });

  it("gives only the gap before a pledge, even at full sharing", () => {
    const v = partnerView({ ...base, sharing: "full" }, [pledge("b", 100000)], "a");
    expect(v).toMatchObject({ level: "gap", remaining: 250000 });
    expect(JSON.stringify(v)).not.toContain("Demo Patient");
  });

  it("opens the full case only after a pledge and consent", () => {
    const full = { ...base, sharing: "full" as const };
    expect(partnerView(full, [pledge("a", 1000)], "a")?.level).toBe("full");
    expect(partnerView({ ...full, consentFull: false }, [pledge("a", 1000)], "a")?.level).toBe("gap");
  });

  it("returns segments as amounts only, oldest first", () => {
    const later = { ...pledge("SECRET-ORG", 700), createdAt: "2026-12-25T00:30:00Z" };
    const v = partnerView(base, [later, pledge("a", 300)], "b");
    expect(v?.segments).toEqual([300, 700]);
    expect(JSON.stringify(v)).not.toContain("SECRET");
  });

  it("never leaks secrets at any level", () => {
    for (const sharing of ["gap", "full"] as const) {
      const json = JSON.stringify(partnerView({ ...base, sharing }, [pledge("a", 1000)], "a"));
      expect(json).not.toContain("SECRET");
      expect(json).not.toContain("1234567");
    }
  });
});

describe("forecastMeals", () => {
  it("averages the same weekdays and rounds up", () => {
    const logs = [
      { location: "Demo Kitchen", date: "2026-12-19", served: 401 },
      { location: "Demo Kitchen", date: "2026-12-12", served: 420 },
      { location: "Demo Kitchen", date: "2026-12-24", served: 9999 },
    ];
    expect(forecastMeals(logs, "2026-12-26")).toEqual([
      { location: "Demo Kitchen", meals: 420, basis: "Average of the last 2 same weekdays" },
    ]);
  });
});
