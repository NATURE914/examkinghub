import { Hono } from 'hono'
import type { Context } from 'hono'
import { getSession } from '../../commerce/access.js'
import { auth } from '../../lib/auth.js'
import { privatePage, returnPath, sameOrigin } from '../browser.js'
import { AccountPage } from './account.js'

const google = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)

function postAuth(c: Context, endpoint: string, body: object) {
  const headers = new Headers(c.req.raw.headers)
  headers.set('Content-Type', 'application/json')
  headers.delete('Content-Length')
  return auth.handler(new Request(new URL('/api/auth/' + endpoint, c.req.url), {
    method: 'POST', headers, body: JSON.stringify(body),
  }))
}

function redirectWithCookies(c: Context, location: string, response: Response) {
  for (const cookie of response.headers.getSetCookie()) c.header('Set-Cookie', cookie, { append: true })
  return c.redirect(location, 303)
}

export const accountRoutes = new Hono()
  .post('/sign-in/google', async c => {
    privatePage(c)
    if (!sameOrigin(c)) return c.text('Invalid form origin', 403)
    const next = returnPath((await c.req.parseBody()).next)
    if (!google) return c.redirect('/sign-in?next=' + encodeURIComponent(next), 303)

    const appUrl = process.env.BETTER_AUTH_URL || c.req.url
    const response = await postAuth(c, 'sign-in/social', {
      provider: 'google', disableRedirect: true, callbackURL: new URL(next, appUrl).href,
      errorCallbackURL: new URL('/sign-in?next=' + encodeURIComponent(next) + '&failed=1', appUrl).href,
    })
    const payload = await response.json().catch(() => null) as { url?: string } | null
    if (!response.ok || !payload?.url || new URL(payload.url).origin !== 'https://accounts.google.com') {
      return c.html(<AccountPage signup={false} next={next} google={google} message="Google sign-in was unavailable." />, 502)
    }
    return redirectWithCookies(c, payload.url, response)
  })
  .post('/sign-out', async c => {
    privatePage(c)
    if (!sameOrigin(c)) return c.text('Invalid form origin', 403)
    const response = await postAuth(c, 'sign-out', {})
    if (!response.ok) return c.text('Sign-out unavailable. Try again.', 503)
    return redirectWithCookies(c, '/', response)
  })

for (const path of ['/sign-in', '/sign-up'] as const) {
  const signup = path === '/sign-up'
  accountRoutes.get(path, async c => {
    privatePage(c)
    const next = returnPath(c.req.query('next'))
    if (await getSession(c)) return c.redirect(next)
    const message = c.req.query('failed') === '1' ? 'Sign-in was cancelled or could not be completed.' : undefined
    return c.html(<AccountPage signup={signup} next={next} google={google} message={message} />)
  })
  accountRoutes.post(path, async c => {
    privatePage(c)
    if (!sameOrigin(c)) return c.text('Invalid form origin', 403)
    const form = await c.req.parseBody()
    const next = returnPath(form.next)
    const email = typeof form.email === 'string' ? form.email.trim() : ''
    const password = typeof form.password === 'string' ? form.password : ''
    const name = typeof form.name === 'string' ? form.name.trim() : ''
    if (!email || !password || (signup && !name)) {
      return c.html(<AccountPage signup={signup} next={next} google={google} message="Complete the required fields." />, 400)
    }
    const response = await postAuth(c, signup ? 'sign-up/email' : 'sign-in/email', {
      email, password, ...(signup && { name }),
    })
    if (!response.ok) {
      const message = response.status === 429 ? 'Too many attempts. Try again later.'
        : signup ? 'Could not create the account. Check your details or sign in.' : 'Could not sign in. Check your email and password.'
      return c.html(<AccountPage signup={signup} next={next} google={google} message={message} />, response.status === 429 ? 429 : 400)
    }
    return redirectWithCookies(c, next, response)
  })
}
