/*
  One set of rules for the page and the Worker, so the form and the API always
  agree on what is valid.
*/

export const EVENT_NAME = /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$/
export const CUSTOMER_ID = /^cus_[a-z0-9_]{2,40}$/

export type Errors = Record<string, string>

export function validateEmail(email: string): string | null {
  const e = email.trim()
  if (!e) return 'Enter your email address.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return 'Enter a valid email, like you@company.com.'
  return null
}

export function validateEvent(input: { event: string; customer: string; value: unknown }): Errors {
  const errors: Errors = {}
  if (!input.event.trim()) errors.event = 'Enter an event name.'
  else if (!EVENT_NAME.test(input.event.trim())) errors.event = 'Use lowercase words separated by dots, like stock.sold.'
  if (!input.customer.trim()) errors.customer = 'Enter a customer id.'
  else if (!CUSTOMER_ID.test(input.customer.trim())) errors.customer = 'Branch ids start with cus_, like cus_branch1.'
  const v = typeof input.value === 'string' ? Number(input.value) : input.value
  if (input.value === '' || input.value === null || input.value === undefined) errors.value = 'Enter a value.'
  else if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) errors.value = 'Value must be a number of 0 or more.'
  else if (v > 1e12) errors.value = 'Value must be under 1 trillion per event.'
  return errors
}

export function validateMeter(input: { event: string; name: string; aggregation: string; unitPrice: unknown; unit: string }, taken: string[] = []): Errors {
  const errors: Errors = {}
  const event = input.event.trim()
  if (!event) errors.event = 'Enter an event name.'
  else if (!EVENT_NAME.test(event)) errors.event = 'Use lowercase words separated by dots, like audio.minutes.'
  else if (taken.includes(event)) errors.event = 'A meter for this event already exists.'
  if (!input.name.trim()) errors.name = 'Enter a display name.'
  else if (input.name.trim().length > 40) errors.name = 'Keep it under 40 characters.'
  if (!['sum', 'count', 'max', 'unique'].includes(input.aggregation)) errors.aggregation = 'Choose an aggregation.'
  const p = typeof input.unitPrice === 'string' ? Number(input.unitPrice) : input.unitPrice
  if (input.unitPrice === '' || input.unitPrice === undefined) errors.unitPrice = 'Enter a price.'
  else if (typeof p !== 'number' || !Number.isFinite(p) || p < 0) errors.unitPrice = 'Price must be 0 or more.'
  else if (p > 10_000) errors.unitPrice = 'Price must be under $10,000 per unit.'
  if (!input.unit.trim()) errors.unit = 'Enter a unit, like minute.'
  else if (!/^[a-z][a-z ]{0,19}$/.test(input.unit.trim())) errors.unit = 'Lowercase letters only, up to 20.'
  return errors
}

export function validateCredits(amount: string): string | null {
  if (!amount.trim()) return 'Enter an amount.'
  const n = Number(amount)
  if (!Number.isFinite(n) || n <= 0) return 'Enter an amount above $0.'
  if (n > 100_000) return 'Grants are capped at $100,000.'
  return null
}
