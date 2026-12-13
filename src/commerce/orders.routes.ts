import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { commerceOperation, orderIdParameter } from './docs'
import * as v from 'valibot'
import { db } from '../lib/db'
import { getSession } from './access'
import { getPlanOptions, serviceIds } from './catalog'
import { confirmPayment, PaymentMismatchError, orderDetail, orderSummary, startPayment } from './orders'

const checkoutSchema = v.strictObject({
  serviceId: v.picklist(serviceIds),
  subjectIds: v.pipe(v.array(v.pipe(v.string(), v.maxLength(64))), v.minLength(1), v.maxLength(9)),
  plan: v.picklist(['selected', 'bundle']),
  displayedAmountKobo: v.pipe(v.number(), v.integer(), v.minValue(1)),
  checkoutKey: v.pipe(v.string(), v.uuid()),
})

export const ordersRoutes = new Hono<{ Variables: { ownerId: string; email: string } }>()
  .use('/api/orders/*', async (c, next) => {
    c.header('Cache-Control', 'private, no-store')
    const session = await getSession(c)
    if (!session) return c.json({ error: 'Sign in required' }, 401)
    c.set('ownerId', session.user.id)
    c.set('email', session.user.email)
    await next()
  })
  .post('/api/orders/checkout', commerceOperation('Orders', 'Create an order and initialize Paystack checkout', {
    200: 'Order status and checkout URL when available', 202: 'Initialization in progress', 400: 'Invalid selection',
    401: 'Sign in required', 409: 'Service unavailable, price changed, or checkout key conflict', 503: 'Retry initialization',
  }, { type: 'object', required: ['serviceId', 'subjectIds', 'plan', 'displayedAmountKobo', 'checkoutKey'], properties: {
    serviceId: { type: 'string', enum: serviceIds }, subjectIds: { type: 'array', items: { type: 'string' } },
    plan: { type: 'string', enum: ['selected', 'bundle'] }, displayedAmountKobo: { type: 'integer' },
    checkoutKey: { type: 'string', format: 'uuid' },
  } }), async c => {
    const input = v.safeParse(checkoutSchema, await c.req.json().catch(() => null))
    if (!input.success) return c.json({ error: 'Invalid checkout request' }, 400)

    const { serviceId, subjectIds, plan, displayedAmountKobo, checkoutKey } = input.output
    const ownerId = c.get('ownerId')
    const where = { ownerId_checkoutKey: { ownerId, checkoutKey } }
    let order = await db.order.findUnique({ where })
    if (!order) {
      const pricing = await db.serviceConfig.findUnique({ where: { id: serviceId } })
      if (!pricing) return c.json({ error: 'Service unavailable' }, 409)
      const selection = getPlanOptions(serviceId, subjectIds, pricing)
      const amountKobo = selection?.options[plan]
      if (!selection || !amountKobo) return c.json({ error: 'Invalid subjects or plan' }, 400)
      if (amountKobo !== displayedAmountKobo) {
        return c.json({ error: 'Pricing changed', options: selection.options }, 409)
      }

      try {
        order = await db.order.create({ data: {
          ownerId, email: c.get('email'), checkoutKey, serviceId, subjectIds,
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
      return c.json({ error: 'Checkout key already used for another selection' }, 409)
    }

    try {
      const current = await startPayment(order)
      if (current.status === 'pending' && !current.paymentUrl) {
        return c.json({ orderId: current.id, status: 'initializing', paymentUrl: null }, 202)
      }
      const summary = orderSummary(current)
      return c.json({ orderId: current.id, status: summary.status, paymentUrl: summary.paymentUrl })
    } catch (error) {
      console.error('Checkout initialization failed', { orderId: order.id, error: error instanceof Error ? error.name : 'UnknownError' })
      return c.json({ error: 'Payment initialization unavailable. Retry with the same checkout key.', orderId: order.id }, 503)
    }
  })
  .get('/api/orders', commerceOperation('Orders', 'List orders for the signed-in customer', {
    200: 'Order history', 400: 'Invalid pagination', 401: 'Sign in required',
  }, undefined, ['limit', 'offset'].map(name => ({ name, in: 'query', schema: { type: 'string' } }))), async c => {
    const rawLimit = c.req.query('limit') ?? '25'
    const rawOffset = c.req.query('offset') ?? '0'
    const limit = Number(rawLimit)
    const offset = Number(rawOffset)
    if (!/^\d+$/.test(rawLimit) || !/^\d+$/.test(rawOffset) ||
        limit < 1 || limit > 100 || offset > 2147483647) {
      return c.json({ error: 'Invalid pagination' }, 400)
    }
    const orders = await db.order.findMany({
      where: { ownerId: c.get('ownerId') }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit, skip: offset,
    })
    return c.json(orders.map(orderSummary))
  })
  .get('/api/orders/:id', commerceOperation('Orders', 'Get order details and its invite when paid', {
    200: 'Order detail', 401: 'Sign in required', 404: 'Order not found',
  }, undefined, [...orderIdParameter]), async c => {
    const id = c.req.param('id')
    if (!/^[a-f\d]{24}$/i.test(id)) return c.json({ error: 'Order not found' }, 404)
    const order = await db.order.findFirst({ where: { id, ownerId: c.get('ownerId') } })
    if (!order) return c.json({ error: 'Order not found' }, 404)
    return c.json(await orderDetail(order))
  })
  .post('/api/orders/:id/verify', commerceOperation('Orders', 'Refresh payment status for an owned order', {
    200: 'Order detail', 401: 'Sign in required', 404: 'Order not found', 409: 'Payment mismatch', 503: 'Verification unavailable',
  }, undefined, [...orderIdParameter]), async c => {
    const id = c.req.param('id')
    if (!/^[a-f\d]{24}$/i.test(id)) return c.json({ error: 'Order not found' }, 404)
    const order = await db.order.findFirst({ where: { id, ownerId: c.get('ownerId') } })
    if (!order) return c.json({ error: 'Order not found' }, 404)

    try {
      const confirmed = await confirmPayment(order.reference)
      if (!confirmed) return c.json({ error: 'Order not found' }, 404)
      return c.json(await orderDetail(confirmed))
    } catch (error) {
      if (error instanceof PaymentMismatchError) return c.json({ error: 'Payment does not match order' }, 409)
      return c.json({ error: 'Payment verification unavailable' }, 503)
    }
  })
