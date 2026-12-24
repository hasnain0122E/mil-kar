import { findDuplicates } from "@/core/duplicates";
import { json, requireStaff, route } from "@/server/http";

const HOUR_MS = 60 * 60 * 1000;

export const GET = route(async () => {
  const { store } = await requireStaff();
  const cases = await store.listCases();
  const hours = cases.flatMap((c) =>
    c.fundedAt ? [(Date.parse(c.fundedAt) - Date.parse(c.createdAt)) / HOUR_MS] : [],
  );
  const flags = cases.reduce((sum, c) => sum + findDuplicates(c, cases).length, 0);
  return json({
    fullyFunded: hours.length,
    possibleDuplicates: flags / 2, // each pair is found from both sides
    averageHoursToFund: hours.length ? hours.reduce((a, b) => a + b, 0) / hours.length : null,
  });
});
