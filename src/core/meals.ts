export interface MealLog {
  location: string;
  date: string; // YYYY-MM-DD
  served: number;
}

export interface MealForecast {
  location: string;
  meals: number;
  basis: string;
}

const weekday = (d: string) => new Date(`${d}T00:00:00Z`).getUTCDay();
const mean = (n: number[]) => n.reduce((a, b) => a + b, 0) / n.length;

/**
 * Tomorrow's meals per location: average of the last four same weekdays,
 * or of the last seven logged days when there are fewer than two. Rounded up to 10.
 */
export function forecastMeals(logs: MealLog[], targetDate: string): MealForecast[] {
  const locations = [...new Set(logs.map((l) => l.location))].sort();
  return locations.flatMap((location) => {
    const past = logs
      .filter((l) => l.location === location && l.date < targetDate)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (past.length === 0) return [];
    const same = past.filter((l) => weekday(l.date) === weekday(targetDate)).slice(0, 4);
    const used = same.length >= 2 ? same : past.slice(0, 7);
    return [
      {
        location,
        meals: Math.ceil(mean(used.map((l) => l.served)) / 10) * 10,
        basis:
          used === same
            ? `Average of the last ${same.length} same weekdays`
            : `Average of the last ${used.length} logged days`,
      },
    ];
  });
}
