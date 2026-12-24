"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { api, messageOf, useLive } from "@/components/api";
import { dateTime, neededByText } from "@/components/dates";
import { FundingBar } from "@/components/FundingBar";
import { NEED_LABEL, pledgeLabel, STATUS_LABEL } from "@/components/labels";
import { PledgeForm } from "@/components/PledgeForm";
import { Button, buttonClass, Loading, Notice, Section } from "@/components/ui";
import { NEXT_STATUS, rupees } from "@/core/rules";
import { Details } from "./Details";
import { Sharing } from "./Sharing";
import type { StaffCase } from "./types";

export default function StaffCasePage(props: PageProps<"/staff/cases/[id]">) {
  const { id } = use(props.params);
  const { data, error, reload } = useLive<StaffCase>(`/staff/cases/${id}?photo=0`);
  const [photo, setPhoto] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const hasPhoto = data?.case.hasPhoto ?? false;

  useEffect(() => {
    if (!hasPhoto) return;
    // The photo is large, so it is loaded once and left out of the polling.
    api<{ photo: string | null }>(`/staff/cases/${id}`).then((d) => setPhoto(d.photo), () => {});
  }, [id, hasPhoto]);

  if (error?.status === 401) {
    return (
      <div className="space-y-4 pt-6">
        <p>Please log in to see this case.</p>
        <Link href="/staff" className={buttonClass()}>
          Log in
        </Link>
      </div>
    );
  }
  if (!data) return error ? <Notice kind="error">{error.message}</Notice> : <Loading />;

  /** Runs one action, shows its problem if it fails, then loads the new state. */
  async function act(path: string, body: object, method = "POST") {
    setBusy(true);
    setProblem(null);
    let ok = true;
    try {
      await api(path, { method, body });
    } catch (e) {
      ok = false;
      setProblem(messageOf(e));
    }
    await reload();
    setBusy(false);
    return ok;
  }

  const c = data.case;
  const open = c.status === "verified" || c.status === "funded";
  const base = `/staff/cases/${id}`;
  const mine = data.pledges.find((p) => p.orgId === data.me.id) ?? null;
  const remaining = Math.max(0, c.amountNeeded - data.segments.reduce((a, b) => a + b, 0));

  return (
    <div>
      <Link href="/staff" className="inline-flex min-h-12 items-center underline underline-offset-4">
        All cases
      </Link>
      <h1 className="text-3xl font-bold">{c.publicHeadline}</h1>
      <p className="mt-1 mb-5">
        {STATUS_LABEL[c.status]}, {NEED_LABEL[c.needType].toLowerCase()}. {neededByText(c.neededBy)}
      </p>
      <FundingBar amountNeeded={c.amountNeeded} segments={data.segments} />

      {(problem || error) && (
        <div className="sticky top-2 z-10 mt-4 rounded-lg bg-paper">
          <Notice kind="error">{problem ?? error?.message}</Notice>
        </div>
      )}

      {data.duplicates.length > 0 && (
        <div className="mt-6">
          <Notice>
            <p className="font-bold">Possible duplicate. Please check, nothing is blocked.</p>
            <ul>
              {data.duplicates.map((d) => (
                <li key={d.caseId}>
                  <Link href={`/staff/cases/${d.caseId}`} className="inline-flex min-h-12 items-center underline underline-offset-4">
                    {d.applicantName}, {STATUS_LABEL[d.status].toLowerCase()}: {d.reasons.join(", ").toLowerCase()}
                  </Link>
                </li>
              ))}
            </ul>
          </Notice>
        </div>
      )}

      <Details c={c} photo={photo} busy={busy} onSave={(edit) => act(base, edit, "PATCH")} />

      {c.status === "submitted" && (
        <Section title="Verify">
          {c.needType === "medical" && (
            <label className="mb-4 flex cursor-pointer gap-4 rounded-lg border-2 border-ink/25 bg-white p-4 has-checked:border-action">
              <input
                type="checkbox"
                checked={c.hospitalCallConfirmed}
                disabled={busy}
                onChange={(e) => act(base, { hospitalCallConfirmed: e.target.checked }, "PATCH")}
                className="mt-0.5 size-6 shrink-0 accent-action"
              />
              <span className="font-semibold">I called the hospital on a number I found myself</span>
            </label>
          )}
          <div className="flex flex-wrap gap-3">
            <Button
              className="flex-1"
              disabled={busy || (c.needType === "medical" && !c.hospitalCallConfirmed)}
              onClick={() => act(`${base}/decision`, { action: "verify" })}
            >
              Verify
            </Button>
            <Reject busy={busy} onReject={() => act(`${base}/decision`, { action: "reject" })} />
          </div>
        </Section>
      )}

      {open && (
        <Sharing c={c} previews={data.previews} busy={busy} onShare={(sharing) => act(`${base}/sharing`, { sharing })} />
      )}

      {open && data.split.shares.length > 0 && (
        <Section title="Suggested split">
          <ul className="divide-y divide-ink/10">
            {data.split.shares.map((s) => (
              <li key={s.orgId} className="flex justify-between gap-4 py-2 tabular-nums">
                <span>{s.orgName}</span>
                <strong>{rupees(s.amount)}</strong>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-ink/70">
            Organisations that have joined and not pledged yet, by their own limits.
            {data.split.shortfall > 0 && ` ${rupees(data.split.shortfall)} is not covered.`}
          </p>
        </Section>
      )}

      {open && (
        <Section title={`Pledge as ${data.me.name}`}>
          <PledgeForm
            path={`${base}/pledge`}
            remaining={remaining}
            suggested={data.split.shares.find((s) => s.orgId === data.me.id)?.amount ?? 0}
            limit={data.me.maxPerCase}
            mine={mine}
            onDone={reload}
          />
        </Section>
      )}

      {data.pledges.length > 0 && (
        <Section title="Pledges">
          <ul className="divide-y divide-ink/10">
            {data.pledges.map((p) => {
              const next = NEXT_STATUS[p.status];
              return (
                <li key={p.id} className="py-3">
                  <span className="flex justify-between gap-4">
                    <span>
                      <span className="font-medium">{p.orgName}</span>
                      <span className="block text-sm text-ink/70">
                        {pledgeLabel(c.needType, p.status)}. Made {dateTime(p.createdAt)}
                      </span>
                    </span>
                    <strong className="tabular-nums">{rupees(p.amount)}</strong>
                  </span>
                  {open && next && (
                    <Button
                      kind="plain"
                      className="mt-2 w-full"
                      disabled={busy}
                      aria-label={`Mark ${p.orgName} as: ${pledgeLabel(c.needType, next)}`}
                      onClick={() => act(`/staff/pledges/${p.id}/status`, { status: next })}
                    >
                      Mark as: {pledgeLabel(c.needType, next)}
                    </Button>
                  )}
                </li>
              );
            })}
          </ul>
          {open && (
            <p className="mt-2 text-sm text-ink/70">
              A pledge is locked once it leaves Pledged. The case closes when it is fully funded and every pledge is confirmed.
            </p>
          )}
        </Section>
      )}

      {c.status !== "submitted" && c.status !== "rejected" && (
        <Section title="Who opened the full case">
          {data.accessLogs.length === 0 ? (
            <p className="text-ink/70">No partner has opened it.</p>
          ) : (
            <ul className="divide-y divide-ink/10">
              {data.accessLogs.map((l) => (
                <li key={l.id} className="flex justify-between gap-4 py-2">
                  <span>{l.actor}</span>
                  <span className="text-ink/70">{dateTime(l.at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Section>
      )}
    </div>
  );
}

/** Rejecting cannot be undone, so it takes a second tap. */
function Reject({ busy, onReject }: { busy: boolean; onReject: () => void }) {
  const [asked, setAsked] = useState(false);
  if (!asked) {
    return (
      <Button kind="danger" className="flex-1" disabled={busy} onClick={() => setAsked(true)}>
        Reject
      </Button>
    );
  }
  return (
    <div className="w-full space-y-3 rounded-lg border-2 border-danger/50 p-4">
      <p className="font-semibold">Reject this case? This cannot be undone.</p>
      <div className="flex gap-3">
        <Button kind="danger" className="flex-1" disabled={busy} onClick={onReject}>
          Yes, reject
        </Button>
        <Button kind="plain" className="flex-1" onClick={() => setAsked(false)}>
          Keep it
        </Button>
      </div>
    </div>
  );
}
