import { defaultStaffId, staff } from './data'
import type { StaffId } from '../domain'

export type DemoSession = { name: string; email: string; staffId: StaffId }
type Account = DemoSession & { password: string }
const demoPassword = 'RayPosDemo1!'
export const demoCredentials = { email: `${defaultStaffId}@raypos.example`, password: demoPassword }
const accounts = new Map<string, Account>(staff.map(person => {
  const email = `${person.id}@raypos.example`
  return [email, { name: person.name, email, staffId: person.id, password: demoPassword }]
}))
const pending = new Map<string, { code: string; expires: number }>()
const normalize = (email: string) => email.trim().toLowerCase()
export const staffEmail = (staffId: StaffId) => `${staffId}@raypos.example`
const sessionOf = ({ name, email, staffId }: Account): DemoSession => ({ name, email, staffId })

// This is a simulation, not an authentication boundary. Never use real passwords here.
export const demoAuth = {
  verify(email: string, password: string) {
    const account = accounts.get(normalize(email))
    return Boolean(account && account.password === password)
  },
  signIn(email: string, password: string) {
    const account = accounts.get(normalize(email))
    if (!account || account.password !== password) throw new Error('That email and password do not match a demo account.')
    return sessionOf(account)
  },
  signUp(name: string, email: string, password: string) {
    email = normalize(email)
    if (!name.trim() || password.length < 8) throw new Error('Enter your name and use at least 8 password characters.')
    if (accounts.has(email)) throw new Error('An account already exists for that email. Try signing in.')
    const account = { name: name.trim(), email, password, staffId: defaultStaffId }
    accounts.set(email, account)
    return sessionOf(account)
  },
  requestReset(email: string) {
    email = normalize(email)
    if (!accounts.has(email)) return null
    const code = String(100000 + Math.floor(Math.random() * 900000))
    pending.set(email, { code, expires: Date.now() + 15 * 60_000 })
    return code
  },
  resetPassword(email: string, code: string, password: string) {
    email = normalize(email)
    const reset = pending.get(email)
    const account = accounts.get(email)
    if (!reset || !account || reset.expires < Date.now() || reset.code !== code.trim()) throw new Error('The code is incorrect or expired. Request a new one and try again.')
    if (password.length < 8) throw new Error('Use at least 8 password characters.')
    accounts.set(email, { ...account, password })
    pending.delete(email)
  },
}
