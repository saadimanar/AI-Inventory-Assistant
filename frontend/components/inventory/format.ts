// Shared display formatting. Currency: Israeli shekel (₪), used everywhere a price or value is shown.

const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "ILS" })
const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "ILS",
  notation: "compact",
  maximumFractionDigits: 1,
})
const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
const longDate = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" })

export const formatCurrency = (value: number) => currency.format(value)
/** ₪1.2K style, for tight rows */
export const formatCompactCurrency = (value: number) =>
  Math.abs(value) < 1000 ? currency.format(value) : compactCurrency.format(value)
export const formatShortDate = (date: Date | number) => shortDate.format(date)
export const formatLongDate = (date: Date | number) => longDate.format(date)

export const DAY_MS = 24 * 60 * 60 * 1000

export function startOfDay(date: Date | number) {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d
}

export function itemValue(item: { quantity: number; price: number }) {
  return item.quantity * item.price
}

export function firstName(displayName: string) {
  return displayName.trim().split(/\s+/)[0] || "there"
}
