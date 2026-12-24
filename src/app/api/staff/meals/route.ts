import { forecastMeals } from "@/core/meals";
import { karachiDate } from "@/server/dates";
import { json, requireStaff, route } from "@/server/http";

export const GET = route(async () => {
  const { store } = await requireStaff();
  const date = karachiDate(1);
  return json({ date, forecasts: forecastMeals(await store.listMealLogs(), date) });
});
