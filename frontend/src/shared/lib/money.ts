/** Money is held in pounds on the frontend; the backend stores pence. */

export function poundsToPence(pounds: number): number {
  return Math.round(Math.round(pounds * 1000) / 10);
}

const whole = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  maximumFractionDigits: 0,
});
const withPence = new Intl.NumberFormat("en-GB", {
  style: "currency",
  currency: "GBP",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "£12,500", or "£12,500.50" when there are pence. */
export function formatMoney(pounds: number): string {
  const pence = poundsToPence(pounds);
  return pence % 100 === 0 ? whole.format(pence / 100) : withPence.format(pence / 100);
}

function trim(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

/** "£12.5k" or "£1.2m", for cards and chart axes. */
export function formatMoneyShort(pounds: number): string {
  const sign = pounds < 0 ? "-" : "";
  const abs = Math.abs(pounds);
  if (abs >= 999_950) return `${sign}£${trim(abs / 1_000_000)}m`;
  if (abs >= 1000) return `${sign}£${trim(abs / 1000)}k`;
  return `${sign}£${Math.round(abs)}`;
}
