import { rupees } from "@/core/rules";

/** One thick bar. Each organisation's pledge is its own segment. */
export function FundingBar({ amountNeeded, segments }: { amountNeeded: number; segments: number[] }) {
  const pledged = segments.reduce((a, b) => a + b, 0);
  const remaining = Math.max(0, amountNeeded - pledged);
  return (
    <div>
      <div
        role="progressbar"
        aria-label="Funding"
        aria-valuemin={0}
        aria-valuemax={amountNeeded}
        aria-valuenow={pledged}
        aria-valuetext={`${rupees(pledged)} of ${rupees(amountNeeded)}`}
        className="flex h-11 overflow-hidden rounded-lg bg-ink/10"
      >
        {segments.map((amount, i) => (
          <div
            key={i}
            className="segment h-full shrink-0 border-r-3 border-paper bg-fund last:border-r-0"
            style={{ width: `${(amount / amountNeeded) * 100}%` }}
          />
        ))}
      </div>
      <div className="mt-2 flex flex-wrap justify-between gap-x-2 tabular-nums">
        <span>
          <strong>{rupees(pledged)}</strong> pledged
        </span>
        <span>{remaining > 0 ? <><strong>{rupees(remaining)}</strong> still needed</> : <strong>Fully funded</strong>}</span>
      </div>
    </div>
  );
}
