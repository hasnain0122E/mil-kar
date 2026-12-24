"use client";

import Link from "next/link";
import { use } from "react";
import { useLive } from "@/components/api";
import { JoinFirst } from "@/components/JoinFirst";
import { PartnerCase } from "@/components/PartnerCase";
import type { Me, MyCase } from "@/components/partnerTypes";
import { PledgeForm } from "@/components/PledgeForm";
import { Loading, Notice, Section } from "@/components/ui";

export default function OrgCasePage(props: PageProps<"/org/cases/[id]">) {
  const { id } = use(props.params);
  const { data, error, reload } = useLive<{ me: Me; case: MyCase }>(`/org/cases/${id}`);
  const back = (
    <Link href="/org" className="inline-flex min-h-12 items-center underline underline-offset-4">
      All open gaps
    </Link>
  );

  if (error?.status === 401) return <JoinFirst />;
  if (error?.status === 404) {
    // Hide what was on screen: the case may have been made private again.
    return (
      <div>
        {back}
        <Notice kind="error">This case is not shared with you.</Notice>
      </div>
    );
  }
  if (!data) return error ? <Notice kind="error">{error.message}</Notice> : <Loading />;

  const c = data.case;
  return (
    <div>
      {back}
      {error && <Notice kind="error">{error.message}</Notice>}
      <h1 className="sr-only">Case</h1>
      <PartnerCase view={c} />
      <Section title={`Pledge as ${data.me.name}`}>
        <PledgeForm
          path={`/org/cases/${id}/pledge`}
          remaining={c.remaining}
          suggested={c.mySuggestedShare}
          limit={data.me.maxPerCase}
          mine={c.myPledge}
          onDone={reload}
        />
      </Section>
    </div>
  );
}
