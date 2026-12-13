import { getSignedCookie, setSignedCookie } from 'hono/cookie'
import type { Context } from 'hono'
import type { Plan, ServiceId } from '../../commerce/catalog.js'
import { draftIdPattern } from '../browser.js'

const lifetime = 30 * 60
const cookieName = 'examking_checkout'

export type Draft = {
  id: string
  serviceId: ServiceId
  subjectIds: string[]
  options: Partial<Record<Plan, number>>
  preferredPlan: Plan
  keys: Record<Plan, string>
  expiresAt: number
}

export async function saveDraft(c: Context, draft: Draft) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret) throw new Error('BETTER_AUTH_SECRET is required for checkout drafts')
  const url = new URL(process.env.BETTER_AUTH_URL || c.req.url)
  await setSignedCookie(c, cookieName, JSON.stringify(draft), secret, {
    path: '/checkout/' + draft.id,
    httpOnly: true,
    secure: url.protocol === 'https:',
    sameSite: 'Lax',
    maxAge: Math.max(0, Math.floor((draft.expiresAt - Date.now()) / 1000)),
  })
}

export async function readDraft(c: Context, id: string) {
  const secret = process.env.BETTER_AUTH_SECRET
  if (!secret || !draftIdPattern.test(id)) return null
  const payload = await getSignedCookie(c, secret, cookieName)
  if (!payload) return null
  const draft = JSON.parse(payload) as Draft
  return draft.id === id && draft.expiresAt > Date.now() ? draft : null
}

export function createDraft(serviceId: ServiceId, subjectIds: string[], options: Draft['options']): Draft {
  return {
    id: crypto.randomUUID(), serviceId, subjectIds, options,
    preferredPlan: options.bundle !== undefined && options.bundle < (options.selected ?? Infinity) ? 'bundle' : 'selected',
    keys: { selected: crypto.randomUUID(), bundle: crypto.randomUUID() },
    expiresAt: Date.now() + lifetime * 1000,
  }
}
