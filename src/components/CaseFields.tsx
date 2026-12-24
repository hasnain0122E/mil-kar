"use client";

import { useId, type ReactNode } from "react";
import { rupees } from "@/core/rules";
import { type CaseForm, type FormErrors, parseRupees } from "./caseForm";
import { Both, inputClass, TwoLines, Ur } from "./ui";

const NEEDS = [
  { value: "medical", en: "Medical", ur: "علاج" },
  { value: "ration", en: "Ration", ur: "راشن" },
  { value: "food", en: "Food", ur: "کھانا" },
] as const;

interface Props {
  form: CaseForm;
  errors: FormErrors;
  onChange: (form: CaseForm) => void;
  /** Shown under the CNIC field. */
  cnicHint: string;
}

/** The editable case form, for the family and for the caseworker. */
export function CaseFields({ form, errors, onChange, cnicHint }: Props) {
  const id = useId();
  const amount = parseRupees(form.amountNeeded);
  const medical = form.needType === "medical";

  type TextKey = Exclude<keyof CaseForm, "needType">;
  const field = (key: TextKey, en: string, ur: string, extra: object = {}, hint?: ReactNode) => {
    const props = {
      id: `${id}-${key}`,
      name: key,
      value: form[key],
      onChange: (e: { target: { value: string } }) => onChange({ ...form, [key]: e.target.value }),
      maxLength: 200,
      "aria-invalid": Boolean(errors[key]),
      "aria-describedby": `${id}-${key}-help`,
      className: `${inputClass} ${errors[key] ? "border-danger" : ""}`,
      dir: "auto",
      ...extra,
    };
    return (
      <div>
        <label htmlFor={props.id} className="mb-1.5 block font-semibold">
          <Both en={en} ur={ur} />
        </label>
        {key.startsWith("summary") ? <textarea rows={4} {...props} maxLength={2000} /> : <input {...props} />}
        <p id={`${id}-${key}-help`} className={errors[key] ? "mt-1 font-medium text-danger" : "mt-1 text-sm text-ink/70"}>
          {errors[key] ? <TwoLines text={errors[key]} /> : hint}
        </p>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <fieldset aria-describedby={`${id}-need-help`}>
        <legend className="mb-1.5 w-full font-semibold">
          <Both en="What help is needed?" ur="کس چیز کی ضرورت ہے؟" />
        </legend>
        <div className="mt-1 grid grid-cols-3 gap-2">
          {NEEDS.map((n) => (
            <label
              key={n.value}
              className="flex min-h-16 cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-ink/25 bg-white px-2 has-checked:border-action has-checked:bg-action has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-action"
            >
              <input
                type="radio"
                name="needType"
                value={n.value}
                checked={form.needType === n.value}
                onChange={() => onChange({ ...form, needType: n.value })}
                className="sr-only"
              />
              <Ur>{n.ur}</Ur>
              <span className="pb-1 text-sm font-medium">{n.en}</span>
            </label>
          ))}
        </div>
        <p id={`${id}-need-help`} className="mt-1 font-medium text-danger">
          {errors.needType && <TwoLines text={errors.needType} />}
        </p>
      </fieldset>

      {field("applicantName", "Your name", "آپ کا نام", { autoComplete: "name" })}
      {field("phone", "Phone", "فون نمبر", { type: "tel", autoComplete: "tel", dir: "ltr" }, "The caseworker will call this number")}
      {medical && field("patientName", "Patient's name", "مریض کا نام")}
      {medical && field("hospitalName", "Hospital", "ہسپتال")}
      {field(
        "amountNeeded",
        "Amount needed (Rs)",
        "کتنی رقم چاہیے",
        { inputMode: "numeric", dir: "ltr" },
        amount > 0 ? rupees(amount) : undefined,
      )}
      {field("neededBy", "Needed by", "کب تک چاہیے", { type: "date", dir: "ltr" })}
      {field("area", "Area", "علاقہ")}
      {field("cnic", "CNIC (optional)", "شناختی کارڈ (ضروری نہیں)", { inputMode: "numeric", dir: "ltr", autoComplete: "off" }, cnicHint)}
      {field("summaryUr", "The need, in Urdu", "ضرورت، اردو میں", { lang: "ur", dir: "rtl" })}
      {field("summaryEn", "The need, in English", "ضرورت، انگریزی میں")}
      {field(
        "publicHeadline",
        "Short public title",
        "مختصر عنوان",
        {},
        "Organisations see this first. Do not write a name, hospital or area here",
      )}
    </div>
  );
}
