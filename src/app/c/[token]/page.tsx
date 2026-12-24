"use client";

import { use } from "react";
import { useLive } from "@/components/api";
import { neededByText } from "@/components/dates";
import { FundingBar } from "@/components/FundingBar";
import { Loading, Notice, TwoLines, Ur } from "@/components/ui";
import type { CaseStatus, NeedType } from "@/core/types";

interface Family {
  needType: NeedType;
  status: CaseStatus;
  amountNeeded: number;
  segments: number[];
  neededBy: string | null;
}

const STEPS = [
  { en: "Received", ur: "درخواست موصول" },
  { en: "Checked", ur: "جانچ پڑتال" },
  { en: "Funding", ur: "رقم کا انتظام" },
  { en: "Arranged", ur: "انتظام مکمل" },
];
/** How many steps are finished. */
const DONE: Record<CaseStatus, number> = { submitted: 1, verified: 2, funded: 4, closed: 4, rejected: 0 };

export default function FamilyPage(props: PageProps<"/c/[token]">) {
  const { token } = use(props.params);
  const { data, error } = useLive<Family>(`/family/${encodeURIComponent(token)}`);

  if (error && (!data || error.status === 404)) {
    return (
      <Notice kind="error">
        {error.status === 404 || error.status === 400 ? (
          <TwoLines text="This link is not valid. Please check it, or speak to your caseworker. · یہ لنک درست نہیں۔ اسے دوبارہ دیکھیں یا اپنے کیس ورکر سے بات کریں۔" />
        ) : (
          error.message
        )}
      </Notice>
    );
  }
  if (!data) return <Loading />;

  if (data.status === "rejected") {
    return (
      <div className="space-y-4 pt-4">
        <h1 className="text-2xl">
          <Ur className="block font-bold">ہم اس درخواست کی تصدیق نہیں کر سکے۔ براہ کرم اپنے کیس ورکر سے بات کریں۔</Ur>
        </h1>
        <p className="text-lg">We could not verify this request. Please speak to your caseworker.</p>
      </div>
    );
  }

  const done = DONE[data.status];
  const arranged = done === STEPS.length;
  const medical = data.needType === "medical";
  return (
    <div>
      <div aria-live="polite">
        {arranged ? (
          <h1 className="py-4 text-center">
            <Ur className="block text-4xl font-bold text-action">{medical ? "علاج کا انتظام ہو گیا" : "مدد کا انتظام ہو گیا"}</Ur>
            <span className="mt-3 block text-2xl font-bold">
              {medical ? "Ilaaj ka intezam ho gaya ❤️" : "Madad ka intezam ho gaya ❤️"}
            </span>
          </h1>
        ) : (
          <h1>
            <Ur className="block text-3xl font-bold">آپ کی درخواست</Ur>
            <span className="text-2xl font-bold">Your request</span>
          </h1>
        )}
      </div>
      <p className="mt-2 mb-5">{!arranged && neededByText(data.neededBy)}</p>

      <FundingBar amountNeeded={data.amountNeeded} segments={data.segments} />

      <ol className="mt-8">
        {STEPS.map((s, i) => {
          const finished = i < done;
          const now = i === done;
          return (
            <li key={s.en} aria-current={now ? "step" : undefined} className="relative flex gap-4 pb-6 last:pb-0">
              {i < STEPS.length - 1 && (
                <span aria-hidden className={`absolute top-4 bottom-0 left-[0.8rem] w-0.5 translate-y-3 ${finished ? "bg-action" : "bg-ink/20"}`} />
              )}
              <span
                aria-hidden
                className={`relative mt-2.5 grid size-7 shrink-0 place-items-center rounded-full border-2 ${
                  finished ? "border-action bg-action text-white" : now ? "border-action bg-paper" : "border-ink/25 bg-paper"
                }`}
              >
                {finished && (
                  <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <path d="M3 8.5l3.2 3L13 5" />
                  </svg>
                )}
              </span>
              <span className={`flex flex-1 items-center justify-between gap-3 ${finished || now ? "" : "text-ink/60"}`}>
                <span className={now ? "font-bold" : "font-medium"}>
                  {s.en}
                  <span className="sr-only">{finished ? ", done" : now ? ", now" : ", not yet"}</span>
                </span>
                <Ur className={now ? "font-bold" : ""}>{s.ur}</Ur>
              </span>
            </li>
          );
        })}
      </ol>

      {error ? (
        <div className="mt-8">
          <Notice kind="error">{error.message}</Notice>
        </div>
      ) : (
        !arranged && (
          <p className="mt-8 text-ink/70">
            <TwoLines text="This page updates by itself. · یہ صفحہ خود بخود تازہ ہوتا رہتا ہے۔" />
          </p>
        )
      )}
    </div>
  );
}
