import type { orderDetail, orderSummary } from '../../commerce/orders.js'
import { catalog, serviceIds } from '../../commerce/catalog.js'
import { Layout } from '../layout.js'
import { formatKobo } from '../money.js'

const states: Record<string, string> = {
  pending: 'Payment pending', paid: 'Payment confirmed', failed: 'Payment failed',
  abandoned: 'Payment cancelled', initialization_failed: 'Payment could not be started',
}

function serviceLabel(id: string) {
  const serviceId = serviceIds.find(serviceId => serviceId === id)
  return serviceId ? catalog[serviceId].label : id
}

export function OrderList({ orders, page, hasNext }: {
  orders: ReturnType<typeof orderSummary>[]; page: number; hasNext: boolean
}) {
  return <Layout title="My Orders" active="/orders"><section class="wrap page orders-page" hx-history="false">
    <div class="orders-heading"><h1>My Orders</h1><form method="post" action="/sign-out"><button class="button button-secondary">Sign out</button></form></div>
    {orders.length === 0 && <div class="checkout-panel"><p>You have no exam service orders yet.</p><a class="button" href="/services">Explore services</a></div>}
    {orders.length > 0 && <ul class="order-list">
      {orders.map(order => <li><a href={`/orders/${order.id}`}>
        <span><strong>{serviceLabel(order.serviceId)}</strong><small>{states[order.status] ?? order.status}</small></span>
        <span>{formatKobo(order.amountKobo)} <span aria-hidden="true">→</span></span>
      </a></li>)}
    </ul>}
    {page > 1 && <a class="back-link" href={`/orders?page=${page - 1}`}>← Previous orders</a>}
    {hasNext && <a class="back-link" href={`/orders?page=${page + 1}`}>More orders →</a>}
  </section></Layout>
}

export function OrderStatus({ order, message }: { order: Awaited<ReturnType<typeof orderDetail>>; message?: string }) {
  const verify = `/orders/${order.id}/verify`
  return <div class="checkout-panel" id="order-status" aria-live="polite" hx-history="false">
    <h1>{states[order.status] ?? 'Order details'}</h1>
    <p class="checkout-subtitle">{serviceLabel(order.serviceId)} · {formatKobo(order.amountKobo)}</p>
    <p class="checkout-subtitle">{order.subjectLabels.join(', ')} · {order.plan === 'bundle' ? (order.serviceId === 'jamb' ? '4-subject package' : 'Bundle') : 'Selected subjects'}</p>
    {message && <p class="form-message" role="alert">{message}</p>}
    {order.status === 'paid' && (
      order.inviteUrl
        ? <a class="button full-button" href={order.inviteUrl} rel="noreferrer">Join the WhatsApp group</a>
        : <p class="checkout-subtitle">The invite is temporarily unavailable. <a href="/contact">Contact support</a>.</p>
    )}
    {order.status === 'pending' && <>
      <p class="checkout-subtitle">If you already paid, check your payment status.</p>
      {order.paymentUrl
        ? <a class="button full-button" href={order.paymentUrl}>Continue to Paystack</a>
        : <form method="post" action={`/orders/${order.id}/resume`}><button class="button full-button">Continue to payment</button></form>}
      <form method="post" action={verify} hx-post={verify} hx-target="#order-status" hx-swap="outerHTML">
        <button class="button button-secondary full-button">Check payment status</button>
      </form>
    </>}
    {['failed', 'abandoned', 'initialization_failed'].includes(order.status) &&
      <form method="post" action={`/orders/${order.id}/retry`}><button class="button full-button">Start a new attempt</button></form>}
  </div>
}

export function OrderPage({ order, message }: Parameters<typeof OrderStatus>[0]) {
  return <Layout title="Order details" active="/orders"><section class="wrap page checkout-page" hx-history="false">
    <a class="back-link" href="/orders">← My Orders</a>
    <OrderStatus order={order} message={message} />
  </section></Layout>
}
