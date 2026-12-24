"use client";

import { useState } from "react";
import { SHARING_LABEL } from "@/components/labels";
import { PartnerCase } from "@/components/PartnerCase";
import { Button, Section } from "@/components/ui";
import type { SharingLevel } from "@/core/types";
import type { CaseDetails, StaffCase } from "./types";

const HELP: Record<SharingLevel, string> = {
  private: "Only your organisation sees this case",
  gap: "Partners see the title, amount, gap and date. No name",
  full: "As gap only, and partners that pledge also see the full case",
};

interface Props {
  c: CaseDetails;
  previews: StaffCase["previews"];
  busy: boolean;
  onShare: (level: SharingLevel) => Promise<boolean>;
}

export function Sharing({ c, previews, busy, onShare }: Props) {
  const [picked, setPicked] = useState<SharingLevel | null>(null);
  const level = picked ?? c.sharing;
  const agreed = { private: true, gap: c.consentGap, full: c.consentGap && c.consentFull };

  return (
    <Section title="Share the gap">
      <p className="mb-3">
        Now: <strong>{SHARING_LABEL[c.sharing]}</strong>
      </p>
      <fieldset className="space-y-2">
        <legend className="sr-only">Who can see this case</legend>
        {(["private", "gap", "full"] as const).map((l) => (
          <label
            key={l}
            className="flex cursor-pointer gap-3 rounded-lg border-2 border-ink/25 bg-white p-3 has-checked:border-action has-disabled:cursor-not-allowed has-disabled:bg-transparent has-disabled:text-ink/60"
          >
            <input
              type="radio"
              name="sharing"
              checked={level === l}
              disabled={!agreed[l]}
              onChange={() => setPicked(l)}
              className="mt-0.5 size-6 shrink-0 accent-action"
            />
            <span>
              <span className="block font-semibold">{SHARING_LABEL[l]}</span>
              <span className="text-sm">{agreed[l] ? HELP[l] : "The family did not agree to this"}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <div className="mt-5">
        <h3 className="mb-2 font-semibold">What partners will see</h3>
        {level === "private" && <p className="text-ink/70">Nothing. The case stays private.</p>}
        {level !== "private" && previews.gap && (
          <div className="rounded-lg border-2 border-dashed border-ink/25 p-4">
            <PartnerCase view={previews.gap} />
          </div>
        )}
        {level === "full" && previews.full && (
          <>
            <h3 className="mt-4 mb-2 font-semibold">After they pledge</h3>
            <div className="rounded-lg border-2 border-dashed border-ink/25 p-4">
              <PartnerCase view={previews.full} />
            </div>
          </>
        )}
      </div>

      <Button
        className="mt-4 w-full"
        disabled={busy || level === c.sharing}
        onClick={async () => {
          if (await onShare(level)) setPicked(null);
        }}
      >
        {level === c.sharing ? `Shared as: ${SHARING_LABEL[level]}` : `Change to: ${SHARING_LABEL[level]}`}
      </Button>
    </Section>
  );
}
