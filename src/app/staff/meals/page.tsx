"use client";

import Link from "next/link";
import { useLive } from "@/components/api";
import { buttonClass, Loading, Notice } from "@/components/ui";
import type { MealForecast } from "@/core/meals";

const count = new Intl.NumberFormat("en-IN");

export default function MealsPage() {
  const { data, error } = useLive<{ date: string; forecasts: MealForecast[] }>("/staff/meals");
  if (error?.status === 401) {
    return (
      <div className="space-y-4 pt-6">
        <p>Please log in to see the meals.</p>
        <Link href="/staff" className={buttonClass()}>
          Log in
        </Link>
      </div>
    );
  }
  if (!data) return error ? <Notice kind="error">{error.message}</Notice> : <Loading />;

  const day = new Date(`${data.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const total = data.forecasts.reduce((sum, f) => sum + f.meals, 0);
  return (
    <div>
      <Link href="/staff" className="inline-flex min-h-12 items-center underline underline-offset-4">
        All cases
      </Link>
      <h1 className="text-3xl font-bold">Tomorrow&apos;s meals</h1>
      <p className="mt-1 mb-6">{day}</p>
      {error && <Notice kind="error">{error.message}</Notice>}
      {data.forecasts.length === 0 ? (
        <p className="py-8 text-ink/70">There are no meal logs yet, so there is nothing to work out.</p>
      ) : (
        <>
          <ul className="divide-y-2 divide-ink/10 border-y-2 border-ink/10">
            {data.forecasts.map((f) => (
              <li key={f.location} className="flex items-center justify-between gap-4 py-4">
                <span>
                  <span className="block text-lg font-bold">{f.location}</span>
                  <span className="text-sm text-ink/70">{f.basis}</span>
                </span>
                <strong className="text-3xl tabular-nums">{count.format(f.meals)}</strong>
              </li>
            ))}
            <li className="flex items-center justify-between gap-4 py-4 text-lg">
              <span className="font-bold">All locations</span>
              <strong className="text-3xl tabular-nums">{count.format(total)}</strong>
            </li>
          </ul>
          <p className="mt-4">
            Worked out from meals served on past days, rounded up to the next 10. It is only a guide. The kitchen decides.
          </p>
        </>
      )}
    </div>
  );
}
