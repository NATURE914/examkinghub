import { createHmac, timingSafeEqual } from 'node:crypto'

export class PaystackError extends Error {
  constructor(readonly statusCode: number) {
    super('Paystack request failed')
  }
}

async function request<T>(path: string, payload?: object): Promise<T> {
  const secret = process.env.PAYSTACK_SECRET_KEY
  if (!secret) throw new Error('PAYSTACK_SECRET_KEY is missing')

  const response = await fetch('https://api.paystack.co' + path, {
    method: payload ? 'POST' : 'GET',
    headers: { Authorization: 'Bearer ' + secret, 'Content-Type': 'application/json' },
    body: payload ? JSON.stringify(payload) : undefined,
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) throw new PaystackError(response.status)
  const result = await response.json() as { status: boolean; data: T }
  if (!result.status || !result.data) throw new PaystackError(502)
  return result.data
}

export function initializePayment(order: {
  email: string; amountKobo: number; currency: string; reference: string
}) {
  const origin = process.env.COMMERCE_API_ORIGIN
  if (!origin) throw new Error('COMMERCE_API_ORIGIN is missing')
  return request<{ authorization_url: string; reference: string }>('/transaction/initialize', {
    email: order.email,
    amount: order.amountKobo,
    currency: order.currency,
    reference: order.reference,
    callback_url: new URL('/api/paystack/callback', origin).href,
  })
}

export type VerifiedTransaction = {
  id: number | string
  status: string
  reference: string
  amount: number
  currency: string
}

export function verifyPayment(reference: string) {
  return request<VerifiedTransaction>('/transaction/verify/' + encodeURIComponent(reference))
}

export function matchesOrder(
  payment: VerifiedTransaction,
  order: { reference: string; amountKobo: number; currency: string },
) {
  return payment.status === 'success' && payment.reference === order.reference &&
    payment.amount === order.amountKobo && payment.currency === order.currency &&
    (typeof payment.id === 'number' || typeof payment.id === 'string')
}

function equalSignature(actual: string, expected: Buffer) {
  return /^[a-f0-9]{128}$/i.test(actual) && timingSafeEqual(Buffer.from(actual, 'hex'), expected)
}

export function verifyWebhook(headers: Headers, body: Uint8Array, now = Date.now()) {
  const signingSecret = process.env.PAYSTACK_WEBHOOK_SECRET
  if (signingSecret) {
    const parts = (headers.get('Paystack-Signature') ?? '').split(',').map(part => part.trim())
    const timestamp = parts.find(part => part.startsWith('t='))?.slice(2) ?? ''
    if (!/^\d+$/.test(timestamp) || Math.abs(now / 1000 - Number(timestamp)) > 300) return false
    const digest = createHmac('sha512', signingSecret).update(timestamp + '.').update(body).digest()
    return parts.some(part => part.startsWith('v1=') && equalSignature(part.split(':')[1] ?? '', digest))
  }

  const key = process.env.PAYSTACK_SECRET_KEY
  return Boolean(key && equalSignature(headers.get('x-paystack-signature') ?? '',
    createHmac('sha512', key).update(body).digest()))
}
