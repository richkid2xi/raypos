import { forwardRef } from 'react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { cx } from '../lib/cx'
import { Link } from '../lib/router'
import { Spinner } from './Spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md' | 'lg'
/** Pins a visual state for the style guide. */
export type ForceState = 'hover' | 'focus' | 'pressed'

const base =
  'relative inline-flex select-none items-center justify-center gap-1.5 whitespace-nowrap font-medium tracking-[-0.01em] transition-[background-color,color,border-color,box-shadow,transform] duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-45 active:translate-y-px data-[force=pressed]:translate-y-px'

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-paper text-on-paper shadow-[0_1px_0_rgb(255_255_255/0.18)_inset] hover:bg-ink-2 data-[force=hover]:bg-ink-2 data-[force=pressed]:bg-muted active:bg-muted',
  secondary:
    'bg-panel-3 text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.06)] hover:bg-line data-[force=hover]:bg-line data-[force=pressed]:bg-line-strong active:bg-line-strong',
  outline: 'border border-line-strong text-ink hover:border-muted hover:bg-ink/[0.04] data-[force=hover]:border-muted data-[force=hover]:bg-ink/[0.04] data-[force=pressed]:bg-ink/[0.07]',
  ghost: 'text-ink hover:bg-ink/[0.06] data-[force=hover]:bg-ink/[0.06] data-[force=pressed]:bg-ink/[0.1] active:bg-ink/[0.1]',
  danger: 'bg-danger-bg text-danger hover:bg-danger/20 data-[force=hover]:bg-danger/20 data-[force=pressed]:bg-danger/25 active:bg-danger/25',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'h-10 rounded-control-sm px-3.5 text-[14px]',
  md: 'h-11 rounded-control px-[18px] text-[15px]',
  lg: 'round h-[44px] rounded-pill px-[22px] text-[16px]',
}

type Common = {
  variant?: ButtonVariant
  size?: ButtonSize
  loading?: boolean
  force?: ForceState
  icon?: ReactNode
  iconLeft?: ReactNode
  block?: boolean
  children?: ReactNode
  className?: string
}

export type ButtonProps = Common & ButtonHTMLAttributes<HTMLButtonElement>

export function buttonClass({ variant = 'primary', size = 'md', block, className }: Pick<Common, 'variant' | 'size' | 'block' | 'className'>) {
  return cx(base, variants[variant], sizes[size], block && 'w-full', className)
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant, size, loading, force, icon, iconLeft, block, className, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-force={force}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, block, className })}
      {...rest}
    >
      {loading ? <Spinner className="size-4" /> : iconLeft}
      {children !== undefined && <span>{children}</span>}
      {!loading && icon}
    </button>
  )
})

export type ButtonLinkProps = Common & { href: string; target?: string; rel?: string; 'aria-label'?: string; onClick?: () => void }

export function ButtonLink({ variant, size, block, className, icon, iconLeft, children, force, href, loading: _l, ...rest }: ButtonLinkProps) {
  return (
    <Link href={href} data-force={force} className={buttonClass({ variant, size, block, className })} {...rest}>
      {iconLeft}
      <span>{children}</span>
      {icon}
    </Link>
  )
}
