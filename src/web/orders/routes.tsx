import { Hono } from 'hono'
import { getSession } from '../../commerce/access.js'
import { getPlanOptions, serviceIds } from '../../commerce/catalog.js'
import { checkoutOrder } from '../../commerce/checkout.js'
import { confirmPayment, orderDetail, orderSummary } from '../../commerce/orders.js'
import { db } from '../../lib/db.js'
import { orderIdPattern, privatePage, sameOrigin, signInPath } from '../browser.js'
import { createDraft, saveDraft } from '../checkout/draft.js'
import { OrderList, OrderPage, OrderStatus } from './views.js'

export const webOrderRoutes = new Hono<{ Variables: { customer: { id: string; email: string } } }>()
  .use('/orders/*', async (c, next) => {
    privatePage(c)
    const id = c.req.path.split('/')[2]
    if (id && !orderIdPattern.test(id)) return c.notFound()
    const session = await getSession(c)
    const nextPath = id ? '/orders/' + id : '/orders'
    if (!session) {
      const location = signInPath(nextPath)
      if (c.req.header('HX-Request') === 'true') {
        c.header('HX-Redirect', location)
        return c.body(null, 200)
      }
      return c.redirect(location, 303)
    }
    if (c.req.method === 'POST' && !sameOrigin(c)) return c.text('Invalid form origin', 403)
    c.set('customer', session.user)
    await next()
  })
  .get('/orders', async c => {
    const rawPage = c.req.query('page') ?? '1'
    const page = Number(rawPage)
    if (!/^\d+$/.test(rawPage) || !Number.isSafeInteger(page) || page < 1 || page > 100_000) return c.notFound()
    const orders = await db.order.findMany({
      where: { ownerId: c.get('customer').id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      skip: (page - 1) * 25, take: 26,
    })
    return c.html(<OrderList orders={orders.slice(0, 25).map(orderSummary)} page={page} hasNext={orders.length > 25} />)
  })
  .get('/orders/:id', async c => {
    const order = await db.order.findFirst({ where: { id: c.req.param('id'), ownerId: c.get('customer').id } })
    return order ? c.html(<OrderPage order={await orderDetail(order)} />) : c.notFound()
  })
  .post('/orders/:id/verify', async c => {
    const order = await db.order.findFirst({ where: { id: c.req.param('id'), ownerId: c.get('customer').id } })
    if (!order) return c.notFound()

    let current = order
    let message: string | undefined
    try {
      current = await confirmPayment(order.reference) ?? order
    } catch {
      message = 'Payment status could not be checked. Try again shortly.'
    }
    const detail = await orderDetail(current)
    if (c.req.header('HX-Request') === 'true') return c.html(<OrderStatus order={detail} message={message} />)
    return c.html(<OrderPage order={detail} message={message} />)
  })
  .post('/orders/:id/resume', async c => {
    const customer = c.get('customer')
    const order = await db.order.findFirst({ where: { id: c.req.param('id'), ownerId: customer.id } })
    if (!order) return c.notFound()
    if (order.status !== 'pending') return c.redirect('/orders/' + order.id, 303)

    const serviceId = serviceIds.find(id => id === order.serviceId)
    if (!serviceId || (order.plan !== 'selected' && order.plan !== 'bundle')) return c.notFound()
    const result = await checkoutOrder({
      serviceId, subjectIds: order.subjectIds, plan: order.plan,
      displayedAmountKobo: order.amountKobo, checkoutKey: order.checkoutKey,
    }, customer.id, customer.email)

    if (result.status === 200) return c.redirect(result.body.paymentUrl ?? '/orders/' + order.id, 303)
    const message = result.status === 202 ? 'Payment is being prepared. Try again in a moment.' : result.body.error
    return c.html(<OrderPage order={await orderDetail(order)} message={message} />, result.status)
  })
  .post('/orders/:id/retry', async c => {
    const order = await db.order.findFirst({ where: { id: c.req.param('id'), ownerId: c.get('customer').id } })
    if (!order) return c.notFound()
    if (!['failed', 'abandoned', 'initialization_failed'].includes(order.status)) return c.redirect('/orders/' + order.id, 303)

    const serviceId = serviceIds.find(id => id === order.serviceId)
    if (!serviceId) return c.notFound()
    const pricing = await db.serviceConfig.findUnique({ where: { id: serviceId } })
    const quote = pricing && getPlanOptions(serviceId, order.subjectIds, pricing)
    if (!quote) return c.redirect('/services/' + serviceId, 303)
    const draft = createDraft(serviceId, order.subjectIds, quote.options)
    if ((order.plan === 'selected' || order.plan === 'bundle') && quote.options[order.plan] !== undefined) {
      draft.preferredPlan = order.plan
    }
    await saveDraft(c, draft)
    return c.redirect('/checkout/' + draft.id, 303)
  })
