import { randomUUID } from 'node:crypto'
import { db } from '../lib/db.js'
import { catalog, serviceIds } from './catalog.js'
import { createInviteMailer } from './invite-email.js'

const maxAttempts = 5
const leaseMs = 120_000

async function sendNext(send: ReturnType<typeof createInviteMailer>) {
  const now = new Date()
  const due = { status: 'paid', emailStatus: { in: ['queued', 'sending'] }, emailDueAt: { lte: now } }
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

const send = createInviteMailer()
let stopping = false
process.on('SIGINT', () => { stopping = true })
process.on('SIGTERM', () => { stopping = true })

try {
  while (!stopping) {
    try {
      if (!await sendNext(send)) await Bun.sleep(3_000)
    } catch {
      console.error('Invite email worker could not process the queue')
      await Bun.sleep(5_000)
    }
  }
} finally {
  await db.$disconnect()
}
