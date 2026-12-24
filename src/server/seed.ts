import type { MealLog } from "@/core/meals";
import type { AccessLog, Case, Org, Pledge } from "@/core/types";
import { karachiDate } from "./dates";
import { newFamilyToken } from "./session";

// Everything here is made up.

export interface Seed {
  orgs: Org[];
  cases: Case[];
  pledges: Pledge[];
  accessLogs: AccessLog[];
  mealLogs: MealLog[];
}

export const HOST_ID = "host";
/** The only organisations anyone may sign in as with one tap. */
export const ONE_TAP_ORG_IDS = ["demo-b", "demo-c", "demo-d"];

export function makeSeed(): Seed {
  const ago = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();

  const org = (id: string, name: string, maxPerCase: number): Org => ({
    id,
    name,
    kind: id === HOST_ID ? "host" : "partner",
    maxPerCase,
    supports: ["medical", "ration", "food"],
    joinedAt: id === HOST_ID ? ago(240) : null,
    createdAt: ago(240),
  });

  const blank = {
    sharing: "private" as const,
    consentGap: true,
    consentFull: false,
    cnicHash: null,
    hospitalCallConfirmed: false,
    estimateFileId: null,
    verifiedAt: null,
    fundedAt: null,
  };

  const surgery: Case = {
    ...blank,
    id: "demo-1",
    familyToken: newFamilyToken(),
    needType: "medical",
    status: "verified",
    sharing: "gap",
    consentFull: true,
    applicantName: "Demo Sana",
    phone: "0300-0000001",
    patientName: "Demo Bilal",
    hospitalName: "Demo Children Hospital",
    area: "Demo Town",
    amountNeeded: 350000,
    neededBy: karachiDate(9),
    summaryEn: "A child needs surgery. The hospital has given an estimate of Rs 3,50,000.",
    summaryUr: "ایک بچے کو آپریشن کی ضرورت ہے۔ ہسپتال نے ساڑھے تین لاکھ روپے کا تخمینہ دیا ہے۔",
    publicHeadline: "Child surgery",
    hospitalCallConfirmed: true,
    createdAt: ago(20),
    verifiedAt: ago(18),
  };

  const cases: Case[] = [
    surgery,
    {
      ...surgery,
      ...blank,
      id: "demo-2",
      familyToken: newFamilyToken(),
      status: "submitted",
      applicantName: "Demo Imran",
      phone: "0300-0000002",
      createdAt: ago(3),
    },
    {
      ...blank,
      id: "demo-3",
      familyToken: newFamilyToken(),
      needType: "ration",
      status: "submitted",
      applicantName: "Demo Nasreen",
      phone: "0300-0000003",
      patientName: "",
      hospitalName: "",
      area: "Demo Colony",
      amountNeeded: 12000,
      neededBy: karachiDate(5),
      summaryEn: "A family of six needs one month of ration.",
      summaryUr: "چھ افراد کے ایک خاندان کو ایک ماہ کے راشن کی ضرورت ہے۔",
      publicHeadline: "One month of ration",
      createdAt: ago(2),
    },
    {
      ...blank,
      id: "demo-4",
      familyToken: newFamilyToken(),
      needType: "medical",
      status: "closed",
      sharing: "gap",
      applicantName: "Demo Yousuf",
      phone: "0300-0000004",
      patientName: "Demo Hina",
      hospitalName: "Demo City Hospital",
      area: "Demo Nagar",
      amountNeeded: 80000,
      neededBy: karachiDate(-2),
      summaryEn: "A mother needed an eye operation. The estimate was Rs 80,000.",
      summaryUr: "ایک والدہ کو آنکھ کے آپریشن کی ضرورت تھی۔ تخمینہ اسی ہزار روپے تھا۔",
      publicHeadline: "Eye operation",
      hospitalCallConfirmed: true,
      createdAt: ago(170),
      verifiedAt: ago(166),
      fundedAt: ago(144),
    },
  ];

  const paid = (orgId: string, orgName: string, amount: number, hours: number): Pledge => ({
    id: `demo-4_${orgId}`,
    caseId: "demo-4",
    orgId,
    orgName,
    amount,
    status: "hospital_confirmed",
    createdAt: ago(hours),
  });

  const kitchens: [string, number][] = [
    ["Demo Kitchen East", 420],
    ["Demo Kitchen North", 310],
    ["Demo Kitchen Station", 560],
  ];

  return {
    orgs: [
      org(HOST_ID, "Demo Welfare A", 150000),
      org("demo-b", "Demo Welfare B", 100000),
      org("demo-c", "Demo Welfare C", 60000),
      org("demo-d", "Demo Welfare D", 40000),
    ],
    cases,
    pledges: [paid(HOST_ID, "Demo Welfare A", 50000, 160), paid("demo-c", "Demo Welfare C", 30000, 144)],
    accessLogs: [],
    mealLogs: kitchens.flatMap(([location, usual], k) =>
      Array.from({ length: 28 }, (_, i) => {
        const date = karachiDate(i - 28);
        const friday = new Date(`${date}T00:00:00Z`).getUTCDay() === 5;
        return { location, date, served: usual + (friday ? 90 : 0) + ((i * 17 + k * 11) % 41) - 20 };
      }),
    ),
  };
}
