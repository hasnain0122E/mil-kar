"use client";

import Link from "next/link";
import { useState } from "react";
import { api, messageOf, useLive } from "@/components/api";
import { neededByText } from "@/components/dates";
import { NEED_LABEL, SHARING_LABEL, STATUS_LABEL } from "@/components/labels";
import { Button, inputClass, Loading, Notice } from "@/components/ui";
import { rupees } from "@/core/rules";
import type { Case, CaseStatus } from "@/core/types";
import { DemoControls } from "./DemoControls";

type Row = Pick<
  Case,
  "id" | "needType" | "status" | "sharing" | "applicantName" | "publicHeadline" | "amountNeeded" | "neededBy"
> & { pledged: number; possibleDuplicates: number };

const FILTERS = ["all", "submitted", "verified", "funded", "closed", "rejected"] as const;

export default function StaffPage() {
  const { data, error, reload } = useLive<{ cases: Row[] }>("/staff/cases");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  if (error?.status === 401) return <Login onDone={reload} />;
  if (!data) return error ? <Notice kind="error">{error.message}</Notice> : <Loading />;

  const count = (s: CaseStatus | "all") => data.cases.filter((c) => s === "all" || c.status === s).length;
  const shown = data.cases.filter((c) => filter === "all" || c.status === filter);
  return (
    <div>
      <h1 className="text-3xl font-bold">Cases</h1>
      {error && <Notice kind="error">{error.message}</Notice>}
      <div role="group" aria-label="Show" className="my-5 flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className="min-h-12 rounded-lg border-2 border-ink/25 bg-white px-3 font-medium aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:text-paper"
          >
            {f === "all" ? "All" : STATUS_LABEL[f]} <span className="tabular-nums">{count(f)}</span>
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="py-8 text-ink/70">No cases here.</p>}
      <ul className="divide-y-2 divide-ink/10 border-y-2 border-ink/10">
        {shown.map((c) => (
          <li key={c.id}>
            <Link href={`/staff/cases/${c.id}`} className="block py-4 hover:bg-ink/5">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-lg font-bold">{c.publicHeadline}</span>
                <span className={c.status === "submitted" ? "font-bold text-action" : "text-ink/70"}>{STATUS_LABEL[c.status]}</span>
              </span>
              <span className="block">
                {c.applicantName}, {NEED_LABEL[c.needType].toLowerCase()}
              </span>
              <span className="block tabular-nums">
                {rupees(c.pledged)} of {rupees(c.amountNeeded)} pledged
              </span>
              <span className="block text-sm text-ink/70">
                {neededByText(c.neededBy)}. {SHARING_LABEL[c.sharing]}
              </span>
              {c.possibleDuplicates > 0 && <span className="block font-medium text-danger">Possible duplicate, please check</span>}
            </Link>
          </li>
        ))}
      </ul>
      <DemoControls onReset={reload} />
    </div>
  );
}

function Login({ onDone }: { onDone: () => Promise<void> }) {
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function login() {
    setBusy(true);
    setProblem(null);
    try {
      await api("/staff/login", { body: { pin } });
      await onDone();
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  }

  return (
    <form
      className="mx-auto max-w-sm space-y-4 pt-6"
      onSubmit={(e) => {
        e.preventDefault();
        void login();
      }}
    >
      <h1 className="text-3xl font-bold">Caseworker login</h1>
      <label htmlFor="pin" className="block font-semibold">
        PIN
      </label>
      <input
        id="pin"
        type="password"
        inputMode="numeric"
        autoComplete="current-password"
        required
        maxLength={100}
        value={pin}
        onChange={(e) => setPin(e.target.value)}
        className={inputClass}
      />
      {problem && <Notice kind="error">{problem}</Notice>}
      <Button type="submit" className="w-full" disabled={busy}>
        {busy ? "Checking…" : "Log in"}
      </Button>
    </form>
  );
}
