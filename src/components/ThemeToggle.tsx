import { Moon, Sun } from 'lucide-react'

import { cx } from '../lib/cx'
import { useTheme } from '../lib/theme'

/** Light / dark switch: a small pill with a sliding thumb. */
export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme()
  const items = [
    { value: 'light' as const, label: 'Switch to light mode', Icon: Sun },
    { value: 'dark' as const, label: 'Switch to dark mode', Icon: Moon },
  ]
  return (
    <div role="group" aria-label="Color theme" className={cx('relative inline-flex h-9 shrink-0 items-center rounded-pill border border-ink/10 bg-ink/[0.05] p-0.5', className)}>
      <span
        aria-hidden
        className={cx(
          'absolute top-0.5 left-0.5 size-8 rounded-pill bg-ink shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
          theme === 'dark' && 'translate-x-8',
        )}
      />
      {items.map(({ value, label, Icon }) => {
        const on = theme === value
        return (
          <button
            key={value}
            type="button"
            aria-label={label}
            aria-pressed={on}
            title={label}
            onClick={() => setTheme(value)}
            className={cx('relative z-10 grid size-8 place-items-center rounded-pill transition-colors duration-300', on ? 'text-page' : 'text-muted hover:text-ink')}
          >
            <Icon className="size-4" aria-hidden />
          </button>
        )
      })}
    </div>
  )
}
