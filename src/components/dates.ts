const DAY_MS = 24 * 60 * 60 * 1000;

/** "3 Jan, in 9 days" */
export function neededByText(date: string | null) {
  if (!date) return "No date given";
  const day = new Date(`${date}T00:00:00`);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = Math.round((day.getTime() - today.getTime()) / DAY_MS);
  const text = day.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  if (days < 0) return `Was needed by ${text}`;
  if (days === 0) return `Needed today, ${text}`;
  return `Needed by ${text}, in ${days} ${days === 1 ? "day" : "days"}`;
}

export const dateTime = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
