/** Small fetch wrapper: JSON in, `{ ok, status, data }` out, never throws. */
export async function api<T = unknown>(path: string, init?: { method?: string; body?: unknown; signal?: AbortSignal }) {
  try {
    const res = await fetch(path, {
      method: init?.method ?? (init?.body ? 'POST' : 'GET'),
      headers: init?.body ? { 'Content-Type': 'application/json' } : undefined,
      body: init?.body ? JSON.stringify(init.body) : undefined,
      signal: init?.signal,
    })
    const data = (await res.json().catch(() => null)) as T | null
    return { ok: res.ok, status: res.status, data }
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    return { ok: false, status: 0, data: null }
  }
}

export type FieldErrors = { errors?: Record<string, string>; message?: string }
