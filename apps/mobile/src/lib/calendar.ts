const local = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Colombo", year: "numeric", month: "2-digit", day: "2-digit",
});

// Civil days use ISO keys. UTC arithmetic keeps device time zones and DST out of the grid.
export function colomboDay(instant: Date) {
  const parts = local.formatToParts(instant);
  return ["year", "month", "day"].map(key => parts.find(part => part.type === key)!.value).join("-");
}

const month = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
const fullDate = new Intl.DateTimeFormat("en-GB", {
  timeZone: "UTC", weekday: "long", day: "numeric", month: "long", year: "numeric",
});

export function label(day: string, monthOnly = false) {
  return (monthOnly ? month : fullDate).format(new Date(day));
}

function date(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month - 1, day));
}

export function shiftMonth(day: string, offset: -1 | 1) {
  const [y, m, d] = day.split("-").map(Number);
  const last = date(y, m + offset + 1, 0).getUTCDate();
  return date(y, m + offset, Math.min(d, last)).toISOString().slice(0, 10);
}

export function monthGrid(day: string) {
  const [y, m] = day.split("-").map(Number);
  const start = (date(y, m, 1).getUTCDay() + 6) % 7;
  const length = date(y, m + 1, 0).getUTCDate();
  return Array.from({ length: Math.ceil((start + length) / 7) * 7 }, (_, i) =>
    i < start || i >= start + length ? null : date(y, m, i - start + 1).toISOString().slice(0, 10)
  );
}
