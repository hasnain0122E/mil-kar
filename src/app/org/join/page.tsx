"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, messageOf } from "@/components/api";
import { parseRupees } from "@/components/caseForm";
import { Button, inputClass, Notice } from "@/components/ui";
import { rupees } from "@/core/rules";

export default function JoinPage() {
  const router = useRouter();
  const [orgs, setOrgs] = useState<{ id: string; name: string }[] | null>(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [limit, setLimit] = useState("");
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    api<{ orgs: { id: string; name: string }[] }>("/org/join").then(
      (d) => setOrgs(d.orgs),
      (e) => {
        setOrgs([]);
        setProblem(messageOf(e));
      },
    );
  }, []);

  async function join(body: object) {
    setBusy(true);
    setProblem(null);
    try {
      await api("/org/join", { body });
      router.push("/org");
    } catch (error) {
      setProblem(messageOf(error));
      setBusy(false);
    }
  }

  const amount = parseRupees(limit);
  return (
    <div className="space-y-5 pt-2">
      <div>
        <h1 className="text-3xl font-bold">Join as an organisation</h1>
        <p className="mt-2">You see only the gap: the need, the amount and the date. No names.</p>
      </div>
      {problem && <Notice kind="error">{problem}</Notice>}
      {!orgs && <p role="status">Loading…</p>}
      <div className="space-y-3">
        {orgs?.map((o) => (
          <Button key={o.id} className="min-h-16 w-full text-lg" disabled={busy} onClick={() => join({ orgId: o.id })}>
            {o.name}
          </Button>
        ))}
        {!adding && (
          <Button kind="plain" className="min-h-16 w-full text-lg" disabled={busy} onClick={() => setAdding(true)}>
            New organisation
          </Button>
        )}
      </div>
      {adding && (
        <form
          className="space-y-4 border-t-2 border-ink/10 pt-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!(amount > 0)) return setProblem("Enter your limit as a whole number of rupees");
            void join({ name: name.trim(), maxPerCase: amount });
          }}
        >
          <div>
            <label htmlFor="name" className="mb-1.5 block font-semibold">
              Organisation name
            </label>
            <input id="name" autoFocus required minLength={2} maxLength={60} autoComplete="organization" value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </div>
          <div>
            <label htmlFor="limit" className="mb-1.5 block font-semibold">
              Most you usually give to one case (Rs)
            </label>
            <input id="limit" required inputMode="numeric" autoComplete="off" value={limit} onChange={(e) => setLimit(e.target.value)} className={inputClass} />
            <p className="mt-1 text-sm text-ink/70">{amount > 0 ? rupees(amount) : "Only a guide. You decide each pledge"}</p>
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Joining…" : "Join"}
          </Button>
        </form>
      )}
    </div>
  );
}
