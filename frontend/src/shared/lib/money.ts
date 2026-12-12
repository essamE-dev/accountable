/** Money is held in dollars on the frontend; the backend stores cents. */

export function dollarsToCents(dollars: number): number {
  return Math.round(Math.round(dollars * 1000) / 10);
}

const whole = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const withCents = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "$12,500", or "$12,500.50" when there are cents. */
export function formatMoney(dollars: number): string {
  const cents = dollarsToCents(dollars);
  return cents % 100 === 0 ? whole.format(cents / 100) : withCents.format(cents / 100);
}

function trim(value: number): string {
  return value.toFixed(1).replace(/\.0$/, "");
}

/** "$12.5k" or "$1.2m", for cards and chart axes. */
export function formatMoneyShort(dollars: number): string {
  const sign = dollars < 0 ? "-" : "";
  const abs = Math.abs(dollars);
  if (abs >= 999_950) return `${sign}$${trim(abs / 1_000_000)}m`;
  if (abs >= 1000) return `${sign}$${trim(abs / 1000)}k`;
  return `${sign}$${Math.round(abs)}`;
}
