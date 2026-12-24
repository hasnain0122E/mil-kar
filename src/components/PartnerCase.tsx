import type { FullView, GapView } from "@/core/visibility";
import { neededByText } from "./dates";
import { FundingBar } from "./FundingBar";
import { NEED_LABEL } from "./labels";
import { Ur } from "./ui";

/** One case as a partner sees it. The caseworker's preview uses the same component. */
export function PartnerCase({ view }: { view: GapView | FullView }) {
  return (
    <div>
      <p className="text-2xl font-bold wrap-anywhere">{view.headline}</p>
      <p className="mt-1 mb-4">
        {NEED_LABEL[view.needType]}. {neededByText(view.neededBy)}
      </p>
      <FundingBar amountNeeded={view.amountNeeded} segments={view.segments} />
      {view.level === "full" && (
        <div className="mt-5 space-y-2 wrap-anywhere">
          {view.patientName && <p>Patient: <strong>{view.patientName}</strong></p>}
          {view.hospitalName && <p>Hospital: <strong>{view.hospitalName}</strong></p>}
          {view.summaryEn && <p>{view.summaryEn}</p>}
          {view.summaryUr && <Ur className="block">{view.summaryUr}</Ur>}
        </div>
      )}
    </div>
  );
}
