const TZ = "Africa/Tunis";
export const clock = (date) =>
  new Date(date).toLocaleTimeString("en-GB", {
    timeZone: TZ,
    hour: "2-digit",
    minute: "2-digit",
  });
export function duration(ms) {
  const m = Math.max(0, Math.floor(ms / 60_000));
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
}
// Tunis is UTC+1 all year
export const toInput = (date) =>
  date ? new Date(+new Date(date) + 3_600_000).toISOString().slice(0, 16) : "";
export const fromInput = (value) => (value ? `${value}:00+01:00` : undefined);
