/*
  Deterministic demo metrics: daily sales revenue and stock cost for the last
  N days, shared by the Worker's /api/metrics and the hero card. Replace with
  queries against your own pharmacy sales data.
*/

export type Point = { date: string; revenue: number; cost: number }

function rand(seed: number) {
  const x = Math.sin(seed * 9301 + 49297) * 233280
  return x - Math.floor(x)
}

export const END_DATE = '2026-11-11'

export function series(days: number): Point[] {
  const end = Date.parse(END_DATE + 'T00:00:00Z')
  const out: Point[] = []
  for (let i = 0; i < days; i++) {
    const t = 90 - days + i // position on a 90-day curve, so 30d is the tail of 90d
    const date = new Date(end - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10)
    const trend = 1500 + t * 17 + Math.pow(t, 1.6) * 0.9
    const weekly = Math.sin((t / 7) * Math.PI * 2) * 60
    const revenue = trend + weekly + (rand(t) - 0.5) * 140
    const cost = revenue * (0.36 + rand(t + 300) * 0.05) - t * 1.1
    out.push({ date, revenue: Math.round(revenue * 100) / 100, cost: Math.round(Math.max(cost, 200) * 100) / 100 })
  }
  return out
}

export function totals(points: Point[]) {
  const revenue = points.reduce((s, p) => s + p.revenue, 0)
  const cost = points.reduce((s, p) => s + p.cost, 0)
  return { revenue, cost, margin: revenue ? (revenue - cost) / revenue : 0 }
}
