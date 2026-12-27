import { Hono } from 'hono'

import { series, totals } from '../shared/series'
import { validateEmail, validateEvent, validateMeter } from '../shared/validate'

/*
  The Worker in front of the static site. Every form posts here and is
  validated with the same rules as the page (src/shared/validate.ts). Nothing
  is stored server-side: wire each route to your metering backend, database
  or email provider. Everything that is not /api/* falls through to the built
  assets (single-page-application mode).
*/
type Env = {
  ASSETS: Fetcher
}

const app = new Hono<{ Bindings: Env }>()

const id = (prefix: string) => `${prefix}_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`

async function body(c: { req: { json: <T>() => Promise<T> } }): Promise<Record<string, unknown> | null> {
  const b = await c.req.json<unknown>().catch(() => null)
  return b && typeof b === 'object' && !Array.isArray(b) ? (b as Record<string, unknown>) : null
}

const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

app.get('/api/health', (c) => c.json({ ok: true }))

// Daily revenue and inference cost. GET /api/metrics?range=30|90
app.get('/api/metrics', (c) => {
  const range = Number(c.req.query('range') ?? '30')
  if (range !== 30 && range !== 90) {
    return c.json({ error: 'invalid_request', errors: { range: 'Range must be 30 or 90.' } }, 400)
  }
  const points = series(range)
  return c.json({ range, points, totals: totals(points) })
})

// Ingest one usage event. 202 when accepted, 400 for a bad body, 422 with
// field errors.
app.post('/api/events', async (c) => {
  const b = await body(c)
  if (!b) return c.json({ error: 'invalid_request', message: 'Send a JSON body.' }, 400)
  const input = { event: str(b.event), customer: str(b.customer), value: b.value as unknown }
  const errors = validateEvent(input)
  if (Object.keys(errors).length) return c.json({ error: 'validation_failed', errors }, 422)
  return c.json(
    {
      id: id('evt'),
      object: 'event',
      event: input.event.trim(),
      customer: input.customer.trim(),
      value: Number(input.value),
      received_at: new Date().toISOString(),
      status: 'accepted',
    },
    202,
  )
})

// Create a meter. 201 with the meter, 400 for a bad body, 422 with field errors.
app.post('/api/meters', async (c) => {
  const b = await body(c)
  if (!b) return c.json({ error: 'invalid_request', message: 'Send a JSON body.' }, 400)
  const input = {
    event: str(b.event),
    name: str(b.name),
    aggregation: str(b.aggregation),
    unitPrice: b.unitPrice as unknown,
    unit: str(b.unit),
  }
  const taken = Array.isArray(b.taken) ? b.taken.filter((t): t is string => typeof t === 'string') : []
  const errors = validateMeter(input, taken)
  if (Object.keys(errors).length) return c.json({ error: 'validation_failed', errors }, 422)
  return c.json(
    {
      id: id('mtr'),
      event: input.event.trim(),
      name: input.name.trim(),
      aggregation: input.aggregation,
      unitPrice: Number(input.unitPrice),
      unit: input.unit.trim(),
    },
    201,
  )
})

// Newsletter and sign-in links. Wire these to your email provider.
for (const path of ['/api/subscribe', '/api/signin']) {
  app.post(path, async (c) => {
    const b = await body(c)
    if (!b) return c.json({ error: 'invalid_request', message: 'Send a JSON body.' }, 400)
    const err = validateEmail(str(b.email))
    if (err) return c.json({ error: 'validation_failed', errors: { email: err } }, 422)
    return c.json({ ok: true }, 201)
  })
}

app.all('/api/*', (c) => c.json({ error: 'not_found', message: `No route for ${c.req.method} ${new URL(c.req.url).pathname}` }, 404))

app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw))

export default app
