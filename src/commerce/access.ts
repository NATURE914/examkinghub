import type { Context } from 'hono'
import { auth } from '../lib/auth'

export function getSession(c: Context) {
  return auth.api.getSession({ headers: c.req.raw.headers })
}

export function isAdmin(userId: string) {
  return (process.env.COMMERCE_ADMIN_IDS ?? '').split(',').map(id => id.trim()).includes(userId)
}
