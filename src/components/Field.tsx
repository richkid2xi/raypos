import { forwardRef, useId } from 'react'
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { ChevronDown } from 'lucide-react'

import { cx } from '../lib/cx'

const control =
  'h-11 w-full rounded-control border border-line-strong bg-panel-2 px-3.5 text-[15px] text-ink placeholder:text-faint transition-[border-color,box-shadow] duration-150 outline-none hover:border-muted focus:border-accent focus:shadow-[0_0_0_3px_var(--color-accent-bg)] disabled:cursor-not-allowed disabled:opacity-50 data-[force=hover]:border-muted data-[force=focus]:border-accent data-[force=focus]:shadow-[0_0_0_3px_var(--color-accent-bg)] data-[force=focus]:outline-none aria-[invalid=true]:border-danger/70'

type FieldShell = { label: ReactNode; hint?: ReactNode; error?: string | null; className?: string; force?: 'hover' | 'focus'; mono?: boolean; prefix?: ReactNode }

function Shell({ id, label, hint, error, className, children }: FieldShell & { id: string; children: ReactNode }) {
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1.5 block text-[13px] font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="mt-1.5 text-[13px] text-danger">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

export const Input = forwardRef<HTMLInputElement, FieldShell & Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'>>(function Input(
  { label, hint, error, className, force, mono, prefix, id: idProp, ...rest },
  ref,
) {
  const auto = useId()
  const id = idProp ?? auto
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        {prefix && <span className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-[15px] text-muted">{prefix}</span>}
        <input
          ref={ref}
          id={id}
          data-force={force}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cx(control, mono && 'font-mono text-[14px]', prefix ? 'pl-7' : undefined)}
          {...rest}
        />
      </div>
    </Shell>
  )
})

export const Select = forwardRef<HTMLSelectElement, FieldShell & SelectHTMLAttributes<HTMLSelectElement> & { options: { value: string; label: string }[] }>(function Select(
  { label, hint, error, className, force, options, id: idProp, mono: _m, prefix: _p, ...rest },
  ref,
) {
  const auto = useId()
  const id = idProp ?? auto
  return (
    <Shell id={id} label={label} hint={hint} error={error} className={className}>
      <div className="relative">
        <select
          ref={ref}
          id={id}
          data-force={force}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-err` : hint ? `${id}-hint` : undefined}
          className={cx(control, 'appearance-none pr-10')}
          {...rest}
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" aria-hidden />
      </div>
    </Shell>
  )
})

/** A bare search box with an icon, for filtering tables. */
export const SearchInput = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & { label: string; icon?: ReactNode; force?: 'hover' | 'focus' }>(function SearchInput(
  { label, icon, className, force, ...rest },
  ref,
) {
  return (
    <div className={cx('relative', className)}>
      {icon && <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted">{icon}</span>}
      <input ref={ref} type="search" aria-label={label} placeholder={label} data-force={force} className={cx(control, 'h-10', icon ? 'pl-9' : undefined)} {...rest} />
    </div>
  )
})
