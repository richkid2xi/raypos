/*
  Sign-in state shared by the landing site and the workspace. In production the
  landing site runs on raypos.com and the workspace runs on app.raypos.com, so
  the session is saved in localStorage for this origin and in a cookie on the
  parent domain so the other subdomain can read it.

  The workspace uses simulated accounts for now. Replace these helpers with the
  real backend session when the API is connected.
*/
export type WorkspaceSession = { name: string; email: string; staffId: string }

export const hosts = { landing: 'raypos.com', app: 'app.raypos.com' }

const SESSION_KEY = 'raypos:session'
const SESSION_COOKIE = 'raypos_session'
const MAX_AGE = 60 * 60 * 24 * 30

const host = () => (typeof window === 'undefined' ? '' : window.location.hostname)

export const isAppHost = () => host() === hosts.app
export const isLandingHost = () => {
  const name = host()
  return name === hosts.landing || name === `www.${hosts.landing}`
}
const onLandingDomain = () => host() === hosts.landing || host().endsWith(`.${hosts.landing}`)

function readCookie(name: string) {
  const row = document.cookie.split('; ').find((item) => item.startsWith(`${name}=`))
  return row ? row.slice(name.length + 1) : ''
}

function writeCookie(value: string, maxAge: number) {
  if (!onLandingDomain()) return
  const parts = [`${SESSION_COOKIE}=${encodeURIComponent(value)}`, 'Path=/', `Max-Age=${maxAge}`, 'SameSite=Lax', `Domain=.${hosts.landing}`]
  if (window.location.protocol === 'https:') parts.push('Secure')
  document.cookie = parts.join('; ')
}

const looksValid = (value: unknown): value is WorkspaceSession => {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.name === 'string' && typeof item.email === 'string' && typeof item.staffId === 'string'
}

export function readSession(): WorkspaceSession | null {
  try {
    const stored = window.localStorage.getItem(SESSION_KEY)
    if (stored) {
      const parsed: unknown = JSON.parse(stored)
      if (looksValid(parsed)) return parsed
    }
  } catch {
    /* storage blocked or invalid */
  }
  try {
    const cookie = readCookie(SESSION_COOKIE)
    if (cookie) {
      const parsed: unknown = JSON.parse(decodeURIComponent(cookie))
      if (looksValid(parsed)) return parsed
    }
  } catch {
    /* invalid cookie */
  }
  return null
}

export const hasSession = () => readSession() !== null

export function saveSession(session: WorkspaceSession) {
  try {
    window.localStorage.setItem(SESSION_KEY, JSON.stringify(session))
  } catch {
    /* storage blocked */
  }
  writeCookie(JSON.stringify(session), MAX_AGE)
}

export function clearSession() {
  try {
    window.localStorage.removeItem(SESSION_KEY)
  } catch {
    /* storage blocked */
  }
  if (onLandingDomain()) document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`
  writeCookie('', 0)
}

/** Link to the workspace on the app subdomain in production, or on this origin in local dev. */
export function appHref(path = '/dashboard', search = '', hash = '') {
  return `${isLandingHost() ? `https://${hosts.app}` : ''}${path}${search}${hash}`
}

/** Sign-in or create-account link for the real workspace. */
export function dashboardHref(mode?: 'signup') {
  return appHref('/dashboard', mode === 'signup' ? '?mode=signup' : '')
}

/** Link to the demo workspace. */
export function demoHref() {
  return appHref('/demo')
}

/** Link back to the marketing site. */
export function landingHref(path = '/') {
  return isAppHost() ? `https://${hosts.landing}${path}` : path
}
