import { useEffect, useRef, useState, type FormEvent } from 'react'
import { BrandName, LogoMark } from '../components/Logo'
import { demoAuth, demoCredentials, type DemoSession } from './mock/auth'

export type AuthView = 'login' | 'signup' | 'forgot' | 'reset'
const content = {
  login: ['Sign in', 'Access your pharmacy workspace.', 'Sign in'],
  signup: ['Create an account', 'Try the workflow with a new demo account.', 'Create account'],
  forgot: ['Forgot password?', 'Enter the email associated with your demo account.', 'Get reset code'],
  reset: ['Reset your password', 'Enter the reset code and choose a new demo password.', 'Save new password'],
}
const input = 'min-h-11 w-full rounded-lg border border-line bg-panel px-3 text-sm text-ink placeholder:text-muted focus:border-accent'
const link = 'inline-flex min-h-10 items-center rounded-md text-[13px] font-medium text-accent hover:underline'

export default function AuthScreen({ view, onNavigate, onSession, onGuest }: { view: AuthView; onNavigate: (view: AuthView) => void; onSession: (session: DemoSession) => void; onGuest: () => void }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const [code, setCode] = useState('')
  const [inbox, setInbox] = useState<string | null>(null)
  const [visible, setVisible] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const pending = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const [title, description, action] = content[view]
  const newPassword = view === 'signup' || view === 'reset'
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [view])
  function navigate(next: AuthView) {
    setError(''); setSuccess(''); setPassword(''); setConfirmation(''); setCode(''); setVisible(false)
    onNavigate(next)
  }
  function submit(event: FormEvent) {
    event.preventDefault()
    if (pending.current) return
    setError(''); setSuccess('')
    if (newPassword && password !== confirmation) { setError('The passwords do not match.'); return }
    pending.current = true
    setBusy(true)
    window.setTimeout(() => {
      try {
        if (view === 'login') onSession(demoAuth.signIn(email, password))
        if (view === 'signup') onSession(demoAuth.signUp(name, email, password))
        if (view === 'forgot') {
          setInbox(demoAuth.requestReset(email)); navigate('reset')
        }
        if (view === 'reset') {
          demoAuth.resetPassword(email, code, password)
          setInbox(null); navigate('login'); setSuccess('Password updated. Sign in with your new password.')
        }
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Something went wrong. Try again.')
      } finally {
        pending.current = false
        setBusy(false)
      }
    }, 220)
  }
  return <main className="grid min-h-dvh place-items-center overflow-y-auto bg-page px-4 py-10 font-sans text-sm text-ink">
    <div className="w-full max-w-[400px]">
      <div className="mb-6 flex items-center justify-center gap-2 text-ink">
        <LogoMark className="size-7" />
        <span className="text-[18px] font-medium tracking-[-0.02em]"><BrandName /></span>
      </div>
      <div className="rounded-2xl border border-line bg-panel p-6 sm:p-7">
        <div key={view} className="animate-arrive">
          <h1 ref={heading} tabIndex={-1} className="font-display text-[24px] leading-tight font-medium tracking-[-0.03em] outline-none">{title}</h1>
          <p className="mt-1.5 text-muted">{description}</p>
          <form className="mt-5 space-y-3.5" onSubmit={submit} aria-busy={busy}>
            {view === 'signup' && <label className="grid gap-1.5 text-[13px] font-medium text-ink">Full name<input className={input} autoComplete="name" required maxLength={70} value={name} onChange={e => setName(e.target.value)}/></label>}
            <label className="grid gap-1.5 text-[13px] font-medium text-ink">Email address<input className={input} type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} readOnly={view === 'reset'}/></label>
            {view === 'reset' && <>
              <p className="rounded-lg border border-line bg-soft p-3 text-[13px] text-muted" role="status">{inbox ? <>Simulated inbox code: <strong className="text-ink tabular-nums">{inbox}</strong>. No email was sent.</> : 'No code is available in this demo inbox. Use a registered demo address and request again.'}</p>
              <label className="grid gap-1.5 text-[13px] font-medium text-ink">Reset code<input className={input} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)}/></label>
            </>}
            {view !== 'forgot' && <label className="grid gap-1.5 text-[13px] font-medium text-ink">{newPassword ? 'New password' : 'Password'}<span className="relative"><input className={`${input} pr-18`} type={visible ? 'text' : 'password'} required minLength={newPassword ? 8 : undefined} autoComplete={newPassword ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)}/><button type="button" aria-pressed={visible} className="absolute inset-y-0 right-0 min-w-16 rounded-r-lg px-2 text-[13px] font-medium text-accent hover:bg-soft" onClick={() => setVisible(value => !value)}>{visible ? 'Hide' : 'Show'}</button></span>{newPassword && <span className="text-xs font-normal text-muted">At least 8 characters. Don’t reuse a real password.</span>}</label>}
            {newPassword && <label className="grid gap-1.5 text-[13px] font-medium text-ink">Confirm password<input className={input} type={visible ? 'text' : 'password'} required minLength={8} autoComplete="new-password" value={confirmation} onChange={e => setConfirmation(e.target.value)}/></label>}
            {view === 'login' && <button type="button" className={link} disabled={busy} onClick={() => navigate('forgot')}>Forgot password?</button>}
            {error && <p role="alert" className="rounded-lg bg-negative-soft px-3 py-2 text-[13px] text-negative">{error}</p>}
            {success && <p role="status" className="rounded-lg bg-positive-soft px-3 py-2 text-[13px] text-positive">{success}</p>}
            <button type="submit" className="min-h-11 w-full rounded-lg bg-primary px-4 text-sm font-medium text-accent-ink hover:bg-primary/90 disabled:opacity-60" disabled={busy}>{busy ? 'Working…' : action}</button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
            {view === 'login' ? <button className={link} disabled={busy} onClick={() => navigate('signup')}>Create an account</button> : <button className={link} disabled={busy} onClick={() => navigate('login')}>Back to sign in</button>}
            {view === 'reset' ? <button className={link} disabled={busy} onClick={() => navigate('forgot')}>Request a new code</button> : <button className={link} disabled={busy} onClick={onGuest}>Continue in demo</button>}
          </div>
          {view === 'login' && <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-line bg-soft px-3 py-2"><p className="text-xs text-muted">Accounts are simulated and reset on refresh.</p><button className={`${link} min-h-8`} disabled={busy} onClick={() => { setEmail(demoCredentials.email); setPassword(demoCredentials.password); setError('') }}>Use demo credentials</button></div>}
        </div>
      </div>
      <p className="mt-5 text-center text-xs text-muted">Frontend demo · No real accounts or payments</p>
    </div>
  </main>
}
