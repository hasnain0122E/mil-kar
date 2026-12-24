import type { Case, NeedType, Org, Pledge } from "./types";
import { totalPledged } from "./visibility";

export interface Share {
  orgId: string;
  orgName: string;
  amount: number;
}

export interface Split {
  shares: Share[];
  covered: number;
  shortfall: number;
}

const STEP = 500; // suggest round amounts

/**
 * Suggest who could cover what. Shares are proportional to each organisation's
 * own limit and never exceed it. This is only a suggestion: people decide.
 */
export function suggestSplit(
  gap: number,
  needType: NeedType,
  orgs: Pick<Org, "id" | "name" | "maxPerCase" | "supports">[],
): Split {
  const able = orgs
    .filter((o) => o.maxPerCase > 0 && o.supports.includes(needType))
    .sort((a, b) => b.maxPerCase - a.maxPerCase || a.id.localeCompare(b.id));
  const capacity = able.reduce((sum, o) => sum + o.maxPerCase, 0);
  if (gap <= 0 || capacity === 0) {
    return { shares: [], covered: 0, shortfall: Math.max(0, gap) };
  }

  const target = Math.min(gap, capacity);
  const shares = able.map((o) => ({
    orgId: o.id,
    orgName: o.name,
    amount:
      target === capacity
        ? o.maxPerCase
        : Math.floor((target * o.maxPerCase) / capacity / STEP) * STEP,
  }));

  // Hand out what rounding left over, largest limit first.
  let left = target - shares.reduce((sum, s) => sum + s.amount, 0);
  for (let i = 0; i < shares.length && left > 0; i++) {
    const extra = Math.min(left, able[i].maxPerCase - shares[i].amount);
    shares[i].amount += extra;
    left -= extra;
  }

  return {
    shares: shares.filter((s) => s.amount > 0),
    covered: target,
    shortfall: gap - target,
  };
}

/** The remaining gap, split between joined organisations that have not pledged on this case. */
export function suggestForCase(
  c: Pick<Case, "amountNeeded" | "needType">,
  pledges: Pick<Pledge, "amount" | "orgId">[],
  orgs: Org[],
): Split {
  const pledged = new Set(pledges.map((p) => p.orgId));
  return suggestSplit(
    c.amountNeeded - totalPledged(pledges),
    c.needType,
    orgs.filter((o) => o.joinedAt !== null && !pledged.has(o.id)),
  );
}
