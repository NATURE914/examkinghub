import { db } from '../lib/db.js'
import type { Order } from '../generated/prisma/client.js'
import { deliverInvites } from './invite-delivery.js'
import { initializePayment, matchesOrder, PaystackError, verifyPayment, type VerifiedTransaction } from './paystack.js'

export class PaymentMismatchError extends Error {
  constructor() {
    super('Paystack transaction does not match order')
  }
}

async function lookupPayment(reference: string) {
  try {
    return await verifyPayment(reference)
  } catch (error) {
    if (error instanceof PaystackError && error.statusCode === 404) return null
    throw error
  }
}

export async function confirmPayment(reference: string) {
  const found = await db.order.findUnique({ where: { reference } })
  const order = !found || found.status === 'paid' ? found : await settle(found)
  // Send the invite email in this request: on Vercel there is no background worker.
  if (order?.status === 'paid' && (order.emailStatus === 'queued' || order.emailStatus === 'sending')) {
    await deliverInvites({ orderId: order.id })
  }
  return order
}

async function settle(order: Order) {
  const payment = await lookupPayment(order.reference)
  return payment ? recordPayment(order, payment) : order
}

async function recordPayment(order: Order, payment: VerifiedTransaction) {

  if (payment.status === 'success') {
    if (!matchesOrder(payment, order)) throw new PaymentMismatchError()
    const now = new Date()
    await db.order.updateMany({
      where: { id: order.id, status: { not: 'paid' } },
      data: { status: 'paid', transactionId: String(payment.id), paidAt: now, emailStatus: 'queued', emailDueAt: now },
    })
  } else if (payment.status === 'failed' || payment.status === 'abandoned') {
    await db.order.updateMany({
      where: { id: order.id, status: 'pending' },
      data: { status: payment.status },
    })
  }

  return db.order.findUniqueOrThrow({ where: { id: order.id } })
}

export async function startPayment(order: Order) {
  if (order.status !== 'pending' || order.paymentUrl) return order
  const now = new Date()
  const lease = new Date(now.getTime() + 30_000)
  const claim = await db.order.updateMany({
    where: {
      id: order.id, status: 'pending',
      AND: [
        { OR: [{ paymentUrl: null }, { paymentUrl: { isSet: false } }] },
        { OR: [{ initializationUntil: null }, { initializationUntil: { isSet: false } }, { initializationUntil: { lte: now } }] },
      ],
    },
    data: { initializationUntil: lease },
  })
  if (!claim.count) return db.order.findUniqueOrThrow({ where: { id: order.id } })

  if (order.initializationUntil) {
    const payment = await lookupPayment(order.reference)
    if (payment) {
      const reconciled = await recordPayment(order, payment)
      if (reconciled.status === 'pending') {
        // Paystack has the reference, but this order never exposed a checkout URL.
        await db.order.updateMany({
          where: { id: order.id, status: 'pending', initializationUntil: lease },
          data: { status: 'initialization_failed', initializationUntil: null },
        })
        return db.order.findUniqueOrThrow({ where: { id: order.id } })
      }
      return reconciled
    }
  }

  const initialized = await initializePayment(order)
  if (initialized.reference !== order.reference || new URL(initialized.authorization_url).origin !== 'https://checkout.paystack.com') {
    throw new Error('Unexpected Paystack checkout response')
  }
  await db.order.updateMany({
    where: { id: order.id, status: 'pending', initializationUntil: lease },
    data: { paymentUrl: initialized.authorization_url, initializationUntil: null },
  })
  return db.order.findUniqueOrThrow({ where: { id: order.id } })
}

export function orderSummary(order: Order) {
  return {
    id: order.id, serviceId: order.serviceId, subjectIds: order.subjectIds,
    subjectLabels: order.subjectLabels, plan: order.plan, amountKobo: order.amountKobo,
    currency: order.currency, status: order.status, createdAt: order.createdAt, paidAt: order.paidAt,
    paymentUrl: order.status === 'pending' ? order.paymentUrl : null,
  }
}

export async function orderDetail(order: Order) {
  const config = order.status === 'paid' ? await db.serviceConfig.findUnique({
    where: { id: order.serviceId }, select: { inviteUrl: true },
  }) : null
  return { ...orderSummary(order), inviteUrl: config?.inviteUrl ?? null }
}
