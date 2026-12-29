import { AnimatePresence, motion } from 'motion/react'
import { createContext, useCallback, useContext, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { CheckCircle2 } from 'lucide-react'

type Toast = { id: number; message: string }

const Ctx = createContext<(message: string) => void>(() => {})

/** `const toast = useToast(); toast('Saved')` shows a short confirmation. */
export const useToast = () => useContext(Ctx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Toast[]>([])
  const next = useRef(0)
  const push = useCallback((message: string) => {
    const id = ++next.current
    setItems((t) => [...t.slice(-2), { id, message }])
    window.setTimeout(() => setItems((t) => t.filter((x) => x.id !== id)), 3600)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed right-[max(16px,env(safe-area-inset-right))] top-[calc(84px+env(safe-area-inset-top))] z-[90] flex w-[calc(100%-32px)] max-w-[360px] flex-col gap-2">
        <AnimatePresence initial={false}>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="flex items-start gap-2.5 rounded-control border border-line-strong bg-panel-2 px-4 py-3 text-[14px] text-ink shadow-float"
            >
              <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              {t.message}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  )
}

/** A static toast for the style guide. */
export function ToastPreview({ message }: { message: string }) {
  return (
    <div className="flex max-w-[360px] items-start gap-2.5 rounded-control border border-line-strong bg-panel-2 px-4 py-3 text-[14px] text-ink shadow-float">
      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
      {message}
    </div>
  )
}
