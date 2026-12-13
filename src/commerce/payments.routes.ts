import { Hono } from 'hono'
import { commerceOperation } from './docs.js'
import { confirmPayment, PaymentMismatchError } from './orders.js'
import { verifyWebhook } from './paystack.js'
import { deliverInvites } from './invite-delivery.js'

const referencePattern = /^EK-[a-f0-9-]{36}$/

export const paymentsRoutes = new Hono()
  .get('/api/paystack/callback', commerceOperation('Payments', 'Verify payment on return from Paystack', {
    200: 'Payment status', 303: 'Redirect to configured site', 400: 'Invalid reference', 404: 'Order not found', 409: 'Payment mismatch', 503: 'Verification unavailable',
  }, undefined, [{ name: 'reference', in: 'query', required: true, schema: { type: 'string' } }]), async c => {
    c.header('Cache-Control', 'private, no-store')
    const reference = c.req.query('reference')
    if (!reference || !referencePattern.test(reference)) return c.json({ error: 'Invalid reference' }, 400)

    try {
      const order = await confirmPayment(reference)
      if (!order) return c.json({ error: 'Order not found' }, 404)
      if (process.env.COMMERCE_RETURN_URL) {
        const url = new URL(process.env.COMMERCE_RETURN_URL)
        url.searchParams.set('orderId', order.id)
        return c.redirect(url.href, 303)
      }
      c.header('Vary', 'Accept')
      if (c.req.header('Accept')?.includes('text/html')) return c.redirect('/orders/' + order.id, 303)
      return c.json({ orderId: order.id, status: order.status })
    } catch (error) {
      if (error instanceof PaymentMismatchError) return c.json({ error: 'Payment does not match order' }, 409)
      return c.json({ error: 'Payment verification unavailable' }, 503)
    }
  })
  .post('/api/paystack/webhook', commerceOperation('Payments', 'Confirm a signed Paystack charge.success event', {
    200: 'Event acknowledged', 400: 'Invalid event', 401: 'Invalid signature', 503: 'Retry confirmation',
  }), async c => {
    const body = new Uint8Array(await c.req.arrayBuffer())
    if (!verifyWebhook(c.req.raw.headers, body)) return c.json({ error: 'Invalid signature' }, 401)

    let event
    try {
      event = JSON.parse(new TextDecoder().decode(body))
    } catch {
      return c.json({ error: 'Invalid event' }, 400)
    }
    if (event?.event !== 'charge.success') return c.body(null, 200)
    const reference = event.data?.reference
    if (typeof reference !== 'string' || !referencePattern.test(reference)) return c.body(null, 200)

    try {
      const order = await confirmPayment(reference)
      if (order && order.status !== 'paid') return c.json({ error: 'Payment confirmation pending' }, 503)
      return c.body(null, 200)
    } catch (error) {
      if (error instanceof PaymentMismatchError) {
        console.error('Paystack payment did not match order', { reference })
        return c.body(null, 200)
      }
      return c.json({ error: 'Payment verification unavailable' }, 503)
    }
  })
  .get('/api/cron/invite-emails', async c => {
    const secret = process.env.CRON_SECRET
    if (!secret || c.req.header('Authorization') !== `Bearer ${secret}`) return c.json({ error: 'Unauthorized' }, 401)
    await deliverInvites({ limit: 20 })
    return c.body(null, 204)
  })
