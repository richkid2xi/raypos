// RayPos bills in Ghana Cedis (GHS). en-GH formats it as GH₵1,248.50.
const cedi = new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', minimumFractionDigits: 2, maximumFractionDigits: 2 })
const cedi0 = new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', maximumFractionDigits: 0 })
const int = new Intl.NumberFormat('en-GH')

export const money = (n: number) => cedi.format(n)
export const money0 = (n: number) => cedi0.format(n)
export const count = (n: number) => int.format(Math.round(n))

/** 9_220_000_000 → 9.22B. */
export function compact(n: number) {
  const abs = Math.abs(n)
  if (abs >= 1e9) return `${(n / 1e9).toFixed(2).replace(/\.?0+$/, '')}B`
  if (abs >= 1e6) return `${(n / 1e6).toFixed(2).replace(/\.?0+$/, '')}M`
  if (abs >= 1e4) return `${(n / 1e3).toFixed(1).replace(/\.0$/, '')}k`
  return int.format(Math.round(n))
}

export const pct = (n: number) => `${Math.round(n * 100)}%`

export function shortDate(iso: string) {
  return new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : '')).toLocaleDateString('en-GH', { month: 'short', day: 'numeric', timeZone: 'UTC' })
}

export function longDate(iso: string) {
  return new Date(iso + 'T12:00:00Z').toLocaleDateString('en-GH', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
}

/** Unit prices like 0.000002 read better per million. */
export function unitPrice(price: number, unit: string) {
  if (price < 0.001) return `${money(price * 1_000_000)} / 1M ${unit}s`
  return `${money(price)} / ${unit}`
}
