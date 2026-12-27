import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'

import { docs } from '../content'
import { cx } from '../lib/cx'

/* A tiny highlighter: strings, comments, numbers and keywords. */
const TOKEN = /(#[^\n]*|\/\/[^\n]*)|('(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*")|\b(\d[\d_.]*)\b|\b(import|from|const|await|new|export|print|curl)\b/g

function highlight(code: string): ReactNode[] {
  const out: ReactNode[] = []
  let last = 0
  for (const m of code.matchAll(TOKEN)) {
    const i = m.index ?? 0
    if (i > last) out.push(code.slice(last, i))
    const cls = m[1] ? 'text-faint' : m[2] ? 'text-silver' : m[3] ? 'text-ink-2' : 'text-muted'
    out.push(
      <span key={i} className={cls}>
        {m[0]}
      </span>,
    )
    last = i + m[0].length
  }
  if (last < code.length) out.push(code.slice(last))
  return out
}

export function CodeBlock({ code, title, className, toolbar }: { code: string; title?: ReactNode; className?: string; toolbar?: ReactNode }) {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      /* Clipboard can be blocked (permissions, insecure origin); still confirm visually. */
    }
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), 1600)
  }
  return (
    <div className={cx('overflow-hidden rounded-card-sm border border-line bg-panel', className)}>
      <div className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-3 py-1">
        <div className="min-w-0 pl-1 text-[13px] text-muted">{toolbar ?? title}</div>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-10 items-center gap-1.5 rounded-control-sm px-2.5 text-[13px] text-muted hover:bg-ink/[0.05] hover:text-ink"
        >
          {copied ? <Check className="size-3.5" aria-hidden /> : <Copy className="size-3.5" aria-hidden />}
          <span aria-live="polite">{copied ? docs.copied : docs.copy}</span>
        </button>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-[13px] leading-6 text-ink-2" tabIndex={0} aria-label="Code sample">
        <code>{highlight(code)}</code>
      </pre>
    </div>
  )
}
