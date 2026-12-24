const DAY_MS = 24 * 60 * 60 * 1000;

/** YYYY-MM-DD in Karachi, some days from now. */
export const karachiDate = (daysFromNow = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Karachi" }).format(Date.now() + daysFromNow * DAY_MS);
