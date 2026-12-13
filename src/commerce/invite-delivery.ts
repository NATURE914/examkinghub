import { randomUUID } from 'node:crypto'
import { db } from '../lib/db.js'
import { catalog, serviceIds } from './catalog.js'
import { createInviteMailer } from './invite-email.js'

const maxAttempts = 5
const leaseMs = 120_000

export type InviteMailer = ReturnType<typeof createInviteMailer>

/**
 * Claims and sends the next due invite email, optionally for one order only.
 * Returns false when nothing was due. A lease on the order keeps concurrent
 * senders (the payment callback, the webhook, the worker) from double-sending.
 */
export async function sendNextInvite(send: InviteMailer, orderId?: string) {
  const now = new Date()
  const due = {
    ...(orderId ? { id: orderId } : {}),
    status: 'paid', emailStatus: { in: ['queued', 'sending'] }, emailDueAt: { lte: now },
  }
  const candidate = await db.order.findFirst({ where: due, orderBy: { emailDueAt: 'asc' } })
  if (!candidate) return false

  const emailClaim = randomUUID()
  const claim = await db.order.updateMany({
    where: { id: candidate.id, emailAttempts: candidate.emailAttempts, ...due },
    data: { emailStatus: 'sending', emailDueAt: new Date(now.getTime() + leaseMs), emailClaim },
  })
  if (!claim.count) return true

  const where = { id: candidate.id, emailClaim }
  if (candidate.emailAttempts >= maxAttempts) {
    await db.order.updateMany({ where, data: { emailStatus: 'failed', emailDueAt: null, emailClaim: null } })
    return true
  }

  const attempt = candidate.emailAttempts + 1
  try {
    const service = serviceIds.find(id => id === candidate.serviceId)
    const config = await db.serviceConfig.findUnique({ where: { id: candidate.serviceId } })
    const now = new Date()
    const renewed = await db.order.updateMany({
      where: { ...where, emailDueAt: { gt: now } },
      data: { emailAttempts: attempt, emailDueAt: new Date(now.getTime() + leaseMs) },
    })
    if (!renewed.count) return true
    if (!service || !config) throw new Error('Missing invite configuration')

    await send(candidate, catalog[service].label, config.inviteUrl)
  } catch {
    const failed = attempt >= maxAttempts
    await db.order.updateMany({
      where, data: {
        emailAttempts: attempt, emailStatus: failed ? 'failed' : 'queued',
        emailDueAt: failed ? null : new Date(Date.now() + 60_000 * 2 ** (attempt - 1)),
        emailClaim: null,
      },
    })
    console.error('Invite email attempt failed', { orderId: candidate.id, attempt })
    return true
  }

  await db.order.updateMany({ where, data: { emailStatus: 'sent', emailDueAt: null, emailClaim: null } })
  return true
}

let mailer: InviteMailer | undefined

/**
 * Sends invite emails inside the web app, so no separate worker is needed on
 * Vercel. Sends the given order's email first, then any other emails that are
 * due for a retry (up to `limit`). Never throws: a failed send stays queued.
 */
export async function deliverInvites({ orderId, limit = 3 }: { orderId?: string; limit?: number } = {}) {
  try {
    mailer ??= createInviteMailer()
  } catch (error) {
    console.error('Invite emails are not configured', error instanceof Error ? error.message : error)
    return
  }
  try {
    if (orderId) await sendNextInvite(mailer, orderId)
    for (let i = 0; i < limit; i++) {
      if (!await sendNextInvite(mailer)) break
    }
  } catch (error) {
    console.error('Invite email delivery failed', error instanceof Error ? error.message : error)
  }
}
