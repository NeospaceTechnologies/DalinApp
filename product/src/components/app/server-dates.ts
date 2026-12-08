/** "3 Dec 2026, 14:05" in the couple's time zone, for server-rendered timestamps. */
export function dtfServer(timeZone: string) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  return (iso: string) => f.format(new Date(iso));
}
