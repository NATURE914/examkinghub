import type { Context } from 'hono'

export function sameOrigin(c: Context) {
  const origin = new URL(process.env.BETTER_AUTH_URL || process.env.COMMERCE_API_ORIGIN || c.req.url).origin
  return c.req.header('Origin') === origin
}

export function privatePage(c: Context) {
  c.header('Cache-Control', 'private, no-store')
}

export const draftIdPattern = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i
export const orderIdPattern = /^[a-f\d]{24}$/i

export function returnPath(value: unknown) {
  if (typeof value !== 'string') return '/orders'
  const [root, page, id, extra] = value.split('/')
  if (root !== '' || extra !== undefined) return '/orders'
  if (page === 'admin' && (!id || id === 'services')) return value
  if (page === 'checkout' && id && draftIdPattern.test(id)) return value
  if (page === 'orders' && (!id || orderIdPattern.test(id))) return value
  return '/orders'
}

export function signInPath(next: string) {
  return '/sign-in?next=' + encodeURIComponent(next)
}
