"use client";

import Link from "next/link";
import { useLive } from "@/components/api";
import { neededByText } from "@/components/dates";
import { FundingBar } from "@/components/FundingBar";
import { JoinFirst } from "@/components/JoinFirst";
import { NEED_LABEL } from "@/components/labels";
import type { Me, MyCase } from "@/components/partnerTypes";
import { Loading, Notice } from "@/components/ui";
import { rupees } from "@/core/rules";

export default function OrgPage() {
  const { data, error } = useLive<{ me: Me; cases: MyCase[] }>("/org/cases");
  if (error?.status === 401) return <JoinFirst />;
  if (!data) return error ? <Notice kind="error">{error.message}</Notice> : <Loading />;

  const open = data.cases.filter((c) => !c.funded);
  const done = data.cases.filter((c) => c.funded);
  return (
    <div>
      <p className="text-ink/70">{data.me.name}</p>
      <h1 className="mb-5 text-3xl font-bold">Where help is needed</h1>
      {error && <Notice kind="error">{error.message}</Notice>}
      {open.length === 0 && <p className="border-t-2 border-ink/10 py-8">No open gaps right now. New ones appear here by themselves.</p>}
      <List cases={open} />
      {done.length > 0 && (
        <>
          <h2 className="mt-10 mb-4 text-xl font-bold">Fully funded</h2>
          <List cases={done} />
        </>
      )}
    </div>
  );
}

const List = ({ cases }: { cases: MyCase[] }) => (
  <ul className="divide-y-2 divide-ink/10">
    {cases.map((c) => (
      <li key={c.id}>
        <Link href={`/org/cases/${c.id}`} className="block py-5 hover:bg-ink/5">
          <span className="block text-xl font-bold wrap-anywhere">{c.headline}</span>
          <span className="mb-3 block">
            {NEED_LABEL[c.needType]}. {neededByText(c.neededBy)}
          </span>
          <FundingBar amountNeeded={c.amountNeeded} segments={c.segments} />
          <span className="mt-2 block font-semibold text-action">
            {c.myPledge ? `You pledged ${rupees(c.myPledge.amount)}` : !c.funded && "See the gap and pledge"}
          </span>
        </Link>
      </li>
    ))}
  </ul>
);
