import { randomUUID } from 'node:crypto'
import * as v from 'valibot'
import { db } from '../lib/db.js'
import { getPlanOptions, serviceIds } from './catalog.js'
import { orderSummary, startPayment } from './orders.js'

export const checkoutSchema = v.strictObject({
  serviceId: v.picklist(serviceIds),
  subjectIds: v.pipe(v.array(v.pipe(v.string(), v.maxLength(64))), v.minLength(1), v.maxLength(9)),
  plan: v.picklist(['selected', 'bundle']),
  displayedAmountKobo: v.pipe(v.number(), v.integer(), v.minValue(1)),
  checkoutKey: v.pipe(v.string(), v.uuid()),
})

export async function checkoutOrder(input: v.InferOutput<typeof checkoutSchema>, ownerId: string, email: string) {
  const { serviceId, subjectIds, plan, displayedAmountKobo, checkoutKey } = input
  const where = { ownerId_checkoutKey: { ownerId, checkoutKey } }
  let order = await db.order.findUnique({ where })
  if (!order) {
    const pricing = await db.serviceConfig.findUnique({ where: { id: serviceId } })
    if (!pricing) return { status: 409 as const, body: { error: 'Service unavailable' } }
    const selection = getPlanOptions(serviceId, subjectIds, pricing)
    const amountKobo = selection?.options[plan]
    if (!selection || !amountKobo) return { status: 400 as const, body: { error: 'Invalid subjects or plan' } }
    if (amountKobo !== displayedAmountKobo) {
      return { status: 409 as const, body: { error: 'Pricing changed', options: selection.options } }
    }

    try {
      order = await db.order.create({ data: {
        ownerId, email, checkoutKey, serviceId, subjectIds,
        subjectLabels: selection.subjectLabels, plan, amountKobo, reference: 'EK-' + randomUUID(),
        paymentUrl: null, initializationUntil: null,
      } })
    } catch (error) {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'P2002') throw error
      order = await db.order.findUniqueOrThrow({ where })
    }
  }

  if (order.serviceId !== serviceId || order.plan !== plan || order.amountKobo !== displayedAmountKobo ||
      order.subjectIds.length !== subjectIds.length || !order.subjectIds.every(id => subjectIds.includes(id))) {
    return { status: 409 as const, body: { error: 'Checkout key already used for another selection' } }
  }

  try {
    const current = await startPayment(order)
    if (current.status === 'pending' && !current.paymentUrl) {
      return { status: 202 as const, body: { orderId: current.id, status: 'initializing', paymentUrl: null } }
    }
    const summary = orderSummary(current)
    return { status: 200 as const, body: { orderId: current.id, status: summary.status, paymentUrl: summary.paymentUrl } }
  } catch (error) {
    console.error('Checkout initialization failed', { orderId: order.id, error: error instanceof Error ? error.name : 'UnknownError' })
    return { status: 503 as const, body: { error: 'Payment initialization unavailable. Retry with the same checkout key.', orderId: order.id } }
  }
}
