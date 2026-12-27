import { useCallback, useEffect } from 'react'

import { KEYS, useStored } from './store'

export type Theme = 'dark' | 'light'

/*
  The inline script in index.html sets `data-theme` on <html> before first
  paint. We read it as the initial value so the first render agrees with it.
*/
function initialTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark'
}

/** Stored theme, synced across components and tabs; applies it to <html>. */
export function useTheme() {
  const [theme, setTheme] = useStored<Theme>(KEYS.theme, initialTheme())

  useEffect(() => {
    const root = document.documentElement
    root.dataset.theme = theme
    root.style.colorScheme = theme
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f4f4f0' : '#0b0b0b')
  }, [theme])

  const toggle = useCallback(() => setTheme((t) => (t === 'dark' ? 'light' : 'dark')), [setTheme])

  return { theme, setTheme, toggle }
}
