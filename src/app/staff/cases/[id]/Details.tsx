"use client";

import { useState } from "react";
import { CaseFields } from "@/components/CaseFields";
import { type CaseForm, findErrors, type FormErrors, fromCase, toPayload } from "@/components/caseForm";
import { neededByText } from "@/components/dates";
import { Button, Section, Ur } from "@/components/ui";
import { rupees } from "@/core/rules";
import type { CaseDetails } from "./types";

interface Props {
  c: CaseDetails;
  photo: string | null;
  busy: boolean;
  onSave: (edit: object) => Promise<boolean>;
}

export function Details({ c, photo, busy, onSave }: Props) {
  const [form, setForm] = useState<CaseForm | null>(null); // null: not editing
  const [before, setBefore] = useState<CaseForm | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});

  function edit() {
    setForm(fromCase(c));
    setBefore(fromCase(c));
    setErrors({});
  }

  async function save() {
    if (!form || !before) return;
    const found = findErrors(form);
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    // Send only what changed, so an old screen cannot undo someone else's correction.
    const old: Record<string, unknown> = toPayload(before);
    const changed = Object.entries(toPayload(form)).filter(([key, value]) => value !== old[key]);
    if (changed.length === 0 || (await onSave(Object.fromEntries(changed)))) setForm(null);
  }

  if (form) {
    return (
      <Section title="Edit details">
        <CaseFields
          form={form}
          errors={errors}
          onChange={setForm}
          cnicHint={c.hasCnic ? "A CNIC is on file. Type a new one only to replace it" : "Only a scrambled code is stored"}
        />
        <div className="mt-6 flex gap-3">
          <Button className="flex-1" onClick={save} disabled={busy}>
            {busy ? "Saving…" : "Save"}
          </Button>
          <Button kind="plain" className="flex-1" onClick={() => setForm(null)} disabled={busy}>
            Cancel
          </Button>
        </div>
      </Section>
    );
  }

  const rows: [string, string][] = [
    ["Applicant", c.applicantName],
    ["Phone", c.phone],
    ["CNIC", c.hasCnic ? "On file, number not kept" : "Not given"],
    ...(c.needType === "medical" ? ([["Patient", c.patientName], ["Hospital", c.hospitalName]] as [string, string][]) : []),
    ["Area", c.area],
    ["Amount", rupees(c.amountNeeded)],
    ["Date", neededByText(c.neededBy)],
  ];
  return (
    <Section title="Details">
      <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2">
        {rows.map(([name, value]) => (
          <div key={name} className="contents">
            <dt className="text-ink/70">{name}</dt>
            <dd className="font-medium wrap-anywhere" dir="auto">
              {value || "Not given"}
            </dd>
          </div>
        ))}
      </dl>
      {c.summaryEn && <p className="mt-4 wrap-anywhere">{c.summaryEn}</p>}
      {c.summaryUr && <Ur className="mt-2 block wrap-anywhere">{c.summaryUr}</Ur>}
      {c.hasPhoto &&
        (photo ? (
          // eslint-disable-next-line @next/next/no-img-element -- a private data URL, it must not go through the image cache
          <img src={`data:image/jpeg;base64,${photo}`} alt="Estimate sent by the family" className="mt-4 max-h-[36rem] rounded-lg" />
        ) : (
          <p className="mt-4 text-ink/70">Loading the photo…</p>
        ))}
      <Button kind="plain" className="mt-5" onClick={edit}>
        Edit details
      </Button>
    </Section>
  );
}
