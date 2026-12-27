import { useId } from 'react'
import type { ReactNode } from 'react'

export function Slider({ label, value, min, max, step, onChange, display, valueText }: { label: string; value: number; min: number; max: number; step: number; onChange: (n: number) => void; display: ReactNode; valueText?: string }) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <label htmlFor={id} className="text-[14px] text-muted">
          {label}
        </label>
        <output htmlFor={id} className="tabular text-[17px] text-ink">
          {display}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="range mt-1"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={valueText}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ ['--pct' as string]: `${pct}%` }}
      />
    </div>
  )
}
