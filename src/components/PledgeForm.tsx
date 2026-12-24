"use client";

import { useId, useState } from "react";
import { rupees } from "@/core/rules";
import { api, messageOf } from "./api";
import { parseRupees } from "./caseForm";
import { Button, inputClass, Notice } from "./ui";

interface Props {
  path: string;
  /** What is still needed, not counting this organisation's own pledge. */
  remaining: number;
  suggested: number;
  limit: number;
  mine: { amount: number; status: string } | null;
  onDone: () => Promise<void>;
}

export function PledgeForm({ path, remaining, suggested, limit, mine, onDone }: Props) {
  const id = useId();
  const [typed, setTyped] = useState<string | null>(null); // null: follow the suggestion
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  if (mine && mine.status !== "pledged") {
    return <p>You pledged {rupees(mine.amount)}. It is marked as paid, so it can no longer be changed.</p>;
  }

  const most = remaining + (mine?.amount ?? 0); // a new pledge replaces the old one
  const start = mine?.amount ?? suggested;
  const text = typed ?? (start > 0 ? String(start) : "");
  const amount = parseRupees(text);

  async function pledge() {
    if (!(amount > 0)) return setResult({ ok: false, text: "Enter a whole number of rupees above 0" });
    setBusy(true);
    setResult(null);
    try {
      await api(path, { body: { amount } });
      setTyped(null);
      setResult({ ok: true, text: `Thank you. ${rupees(amount)} pledged` });
    } catch (error) {
      setResult({ ok: false, text: messageOf(error) });
    }
    await onDone();
    setBusy(false);
  }

  if (most === 0) return result ? <Notice kind={result.ok ? "info" : "error"}>{result.text}</Notice> : <p>This case is fully funded. Nothing more is needed.</p>;

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        void pledge();
      }}
    >
      {mine ? (
        <p>You pledged {rupees(mine.amount)}. You can change it until it is marked as paid.</p>
      ) : (
        suggested > 0 && (
          <p>
            Suggested share for you: <strong>{rupees(suggested)}</strong>. You decide the amount.
          </p>
        )
      )}
      <label htmlFor={id} className="block font-semibold">
        Your pledge (Rs)
      </label>
      <input
        id={id}
        inputMode="numeric"
        autoComplete="off"
        value={text}
        onChange={(e) => setTyped(e.target.value)}
        aria-describedby={`${id}-help`}
        className={`${inputClass} text-xl font-semibold tabular-nums`}
      />
      <p id={`${id}-help`} className="text-sm text-ink/70">
        {amount > 0 ? rupees(amount) : "Whole rupees only"}
        {amount > limit && `. This is above your usual limit of ${rupees(limit)}. You can still pledge it`}
      </p>
      {remaining > 0 && (
        <Button kind="plain" className="w-full" onClick={() => setTyped(String(most))} disabled={busy}>
          Cover the rest, {rupees(most)}
          {mine && " in total"}
        </Button>
      )}
      <Button type="submit" className="w-full text-lg" disabled={busy}>
        {busy ? "Saving…" : mine ? "Change my pledge" : "Pledge"}
      </Button>
      {result && <Notice kind={result.ok ? "info" : "error"}>{result.text}</Notice>}
    </form>
  );
}
