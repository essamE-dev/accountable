/**
 * Dates from the API are plain local values: "2026-12-09" for dates and
 * "2026-12-09T14:30:00" for date-times. They are read by splitting the text,
 * never through Date parsing, so they can't shift across time zones.
 */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function parts(value: string) {
  const [datePart, timePart = ""] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const [hour = "00", minute = "00"] = timePart.split(":");
  return { year, month, day, hour, minute };
}

/** "9 Dec 2026" */
export function formatDate(value: string): string {
  const { year, month, day } = parts(value);
  return `${day} ${MONTHS[month - 1]} ${year}`;
}

/** "9 Dec 2026, 14:30" */
export function formatDateTime(value: string): string {
  const { hour, minute } = parts(value);
  return `${formatDate(value)}, ${hour}:${minute}`;
}

/** "2 Dec" */
export function formatDayMonth(value: string): string {
  const { month, day } = parts(value);
  return `${day} ${MONTHS[month - 1]}`;
}

/** "8 Dec, 16:10" */
export function formatDayMonthTime(value: string): string {
  const { hour, minute } = parts(value);
  return `${formatDayMonth(value)}, ${hour}:${minute}`;
}

/** "Wednesday 9 December 2026" for the dashboard greeting. */
export function formatLongDate(moment: Date): string {
  return `${DAYS[moment.getDay()]} ${moment.getDate()} ${LONG_MONTHS[moment.getMonth()]} ${moment.getFullYear()}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** Local "2026-12-09", for date inputs and the API. */
export function toDateInput(moment: Date): string {
  return `${moment.getFullYear()}-${pad(moment.getMonth() + 1)}-${pad(moment.getDate())}`;
}

/** Local "2026-12-09T14:30", for datetime-local inputs and the API. */
export function toDateTimeInput(moment: Date): string {
  return `${toDateInput(moment)}T${pad(moment.getHours())}:${pad(moment.getMinutes())}`;
}
