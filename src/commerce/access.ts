import type { Context } from 'hono'
import { auth } from '../lib/auth.js'

export function getSession(c: Context) {
  return auth.api.getSession({ headers: c.req.raw.headers })
}

export function isAdmin(user: { role?: string | null }) {
  return user.role === 'admin'
}
