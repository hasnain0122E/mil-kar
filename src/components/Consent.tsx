"use client";

import { TwoLines, Ur } from "./ui";

export interface ConsentValue {
  gap: boolean;
  full: boolean;
}

/** Two separate choices, both unticked at first. Full always includes gap. */
export function Consent({ value, onChange }: { value: ConsentValue; onChange: (v: ConsentValue) => void }) {
  return (
    <div className="space-y-4">
      <Box
        checked={value.gap}
        onChange={(gap) => onChange({ gap, full: gap && value.full })}
        en="Share my need without my name"
        ur="میرا نام بتائے بغیر میری ضرورت بتائیں"
        detail="Organisations see only the short title, the amount and the date."
      />
      <Box
        checked={value.full}
        onChange={(full) => onChange({ gap: full || value.gap, full })}
        en="Share my full case with organisations that pledge"
        ur="جو ادارے مدد کا وعدہ کریں، انہیں میرا پورا کیس دکھائیں"
        detail="They also see the patient's name, the hospital and the description. Never your phone or CNIC."
      />
      <p className="text-ink/80">
        <TwoLines text="You can send without ticking these. Then only our caseworker sees your request. · آپ نشان لگائے بغیر بھی بھیج سکتے ہیں۔ پھر صرف ہمارا کیس ورکر آپ کی درخواست دیکھے گا۔" />
      </p>
    </div>
  );
}

function Box({ checked, onChange, en, ur, detail }: { checked: boolean; onChange: (on: boolean) => void; en: string; ur: string; detail: string }) {
  return (
    <label className="flex cursor-pointer gap-4 rounded-lg border-2 border-ink/25 bg-white p-4 has-checked:border-action">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 size-6 shrink-0 accent-action" />
      <span className="flex-1">
        <Ur className="block text-lg">{ur}</Ur>
        <span className="block font-semibold">{en}</span>
        <span className="mt-1 block text-sm text-ink/70">{detail}</span>
      </span>
    </label>
  );
}
