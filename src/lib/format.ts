/** SQLite stores UTC "YYYY-MM-DD HH:MM:SS"; staff see India time. */
export const fmt = (utc: string) =>
  new Date(utc.replace(" ", "T") + "Z").toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });
