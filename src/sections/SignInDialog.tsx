import { useState } from 'react'
import type { FormEvent } from 'react'
import { MailCheck } from 'lucide-react'

import { Button, ButtonLink } from '../components/Button'
import { Dialog } from '../components/Dialog'
import { Input } from '../components/Field'
import { Notice } from '../components/Notice'
import { signIn } from '../content'
import { api } from '../lib/api'
import type { FieldErrors } from '../lib/api'
import { validateEmail } from '../shared/validate'

export function SignInDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [state, setState] = useState<'idle' | 'loading' | 'sent' | 'failed'>('idle')

  const close = () => {
    onClose()
    window.setTimeout(() => {
      setState('idle')
      setError(null)
    }, 300)
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const err = validateEmail(email)
    setError(err)
    if (err) return
    setState('loading')
    const res = await api<FieldErrors>('/api/signin', { body: { email } })
    if (res.ok) setState('sent')
    else if (res.status === 422) {
      setError(res.data?.errors?.email ?? 'Check your email address.')
      setState('idle')
    } else setState('failed')
  }

  return (
    <Dialog open={open} onClose={close} title={state === 'sent' ? signIn.sentTitle : signIn.title} description={state === 'sent' ? undefined : signIn.description}>
      {state === 'sent' ? (
        <div>
          <div className="mb-4 grid size-12 place-items-center rounded-control bg-panel-3 text-ink">
            <MailCheck className="size-5" aria-hidden />
          </div>
          <p className="text-[15px] leading-6 text-ink-2">{signIn.sent(email.trim())}</p>
          <ButtonLink href="/dashboard" variant="secondary" block className="mt-6" onClick={close}>
            {signIn.demo}
          </ButtonLink>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4">
          <Input
            label={signIn.label}
            type="email"
            autoComplete="email"
            placeholder={signIn.placeholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={error}
            data-autofocus
          />
          {state === 'failed' && <Notice tone="error">Something went wrong sending your link. Try again.</Notice>}
          <Button type="submit" block loading={state === 'loading'}>
            {signIn.submit}
          </Button>
          <ButtonLink href="/dashboard" variant="ghost" block onClick={close}>
            {signIn.demo}
          </ButtonLink>
        </form>
      )}
    </Dialog>
  )
}
