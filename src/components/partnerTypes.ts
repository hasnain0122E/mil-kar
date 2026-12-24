import type { PledgeStatus } from "@/core/types";
import type { FullView, GapView } from "@/core/visibility";

export type Me = { name: string; maxPerCase: number };
export type MyCase = (GapView | FullView) & {
  myPledge: { amount: number; status: PledgeStatus } | null;
  mySuggestedShare: number;
};
