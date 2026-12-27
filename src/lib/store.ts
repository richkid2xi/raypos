import { useCallback, useEffect, useState } from 'react'

/*
  localStorage-backed state. Every key the app writes is listed here so you
  can find (or clear) them in one place. Reads and writes never throw: in a
  private window the app simply forgets on reload.
*/
export const KEYS = {
  meters: 'meterly:meters',
  credits: 'meterly:credits',
  usage: 'meterly:usage-delta',
  billing: 'meterly:billing-period',
  lang: 'meterly:docs-lang',
  range: 'meterly:dashboard-range',
  theme: 'raypos:theme',
} as const

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key)
    return raw === null ? fallback : (JSON.parse(raw) as T)
  } catch {
    return fallback
  }
}

export function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* storage full or blocked */
  }
}

const EVENT = 'meterly:store'

/** useState that persists to localStorage and syncs across components and tabs. */
export function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => read(key, initial))
  useEffect(() => {
    const sync = (e: Event) => {
      const k = e instanceof StorageEvent ? e.key : (e as CustomEvent<string>).detail
      if (k === key) setValue(read(key, initial))
    }
    window.addEventListener('storage', sync)
    window.addEventListener(EVENT, sync)
    return () => {
      window.removeEventListener('storage', sync)
      window.removeEventListener(EVENT, sync)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        write(key, v)
        queueMicrotask(() => window.dispatchEvent(new CustomEvent(EVENT, { detail: key })))
        return v
      })
    },
    [key],
  )
  return [value, set] as const
}
