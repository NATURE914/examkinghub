import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { createHmac } from 'node:crypto'
import { db } from '../lib/db.js'
import { getPlanOptions, type ServiceId } from './catalog.js'
import { matchesOrder, verifyWebhook } from './paystack.js'

const orderStore = {
  findUnique: mock(),
  findUniqueOrThrow: mock(),
  findFirst: mock(),
  create: mock(),
  updateMany: mock(),
}
const serviceStore = { findUnique: mock(), findMany: mock(), upsert: mock() }
mock.module('../lib/db', () => ({
  db: new Proxy(db, {
    get(target, property, receiver) {
      if (property === 'order') return orderStore
      if (property === 'serviceConfig') return serviceStore
      return Reflect.get(target, property, receiver)
    },
  }),
}))
const sendInvite = mock(async () => {})
mock.module('./invite-email', () => ({ createInviteMailer: () => sendInvite }))
const { default: app } = await import('../main.js')

const pricing = { perSubjectKobo: 150_000, bundleKobo: 650_000 }
const jamb = ['english-language', 'physics', 'chemistry', 'biology']
const originalSigningSecret = process.env.PAYSTACK_WEBHOOK_SECRET
const originalKey = process.env.PAYSTACK_SECRET_KEY

afterEach(() => {
  if (originalSigningSecret === undefined) delete process.env.PAYSTACK_WEBHOOK_SECRET
  else process.env.PAYSTACK_WEBHOOK_SECRET = originalSigningSecret
  if (originalKey === undefined) delete process.env.PAYSTACK_SECRET_KEY
  else process.env.PAYSTACK_SECRET_KEY = originalKey
})

test('calculates subject and bundle prices for exam services', () => {
  for (const service of ['waec', 'neco'] as ServiceId[]) {
    expect(getPlanOptions(service, jamb, pricing)?.options).toEqual({ selected: 600_000, bundle: 650_000 })
  }
})

test('Midnight Papers offers selected subject pricing only', () => {
  expect(getPlanOptions('midnight', ['english-language'], pricing)?.options).toEqual({ selected: 150_000 })
})

test('JAMB offers one four-subject package regardless of a legacy per-subject price', () => {
  expect(getPlanOptions('jamb', jamb, { perSubjectKobo: 1, bundleKobo: 4_500_000 })?.options)
    .toEqual({ bundle: 4_500_000 })
})

test('JAMB requires four allowed subjects including English', () => {
  expect(getPlanOptions('jamb', jamb.slice(0, 3), pricing)).toBeNull()
  expect(getPlanOptions('jamb', [...jamb, 'mathematics'], pricing)).toBeNull()
  expect(getPlanOptions('jamb', [...jamb.slice(1), 'mathematics'], pricing)).toBeNull()
  expect(getPlanOptions('jamb', [...jamb.slice(0, 3), 'further-mathematics'], pricing)).toBeNull()
  expect(getPlanOptions('jamb', [...jamb.slice(0, 3), 'physics'], pricing)).toBeNull()
})

test('payment requires correct reference, currency, amount and success', () => {
  const order = { reference: 'EK-example', amountKobo: 300_000, currency: 'NGN' }
  const payment = { id: 1, status: 'success', reference: order.reference, amount: 300_000, currency: 'NGN' }
  expect(matchesOrder(payment, order)).toBe(true)
  for (const changes of [{ status: 'pending' }, { amount: 1 }, { currency: 'USD' }, { reference: 'another' }]) {
    expect(matchesOrder({ ...payment, ...changes }, order)).toBe(false)
  }
})

test('timestamped signature verifies the raw body and rejects stale requests', () => {
  process.env.PAYSTACK_WEBHOOK_SECRET = 'test-signer'
  const body = new TextEncoder().encode('{"event": "charge.success"}')
  const now = 1760270400000
  const timestamp = String(now / 1000)
  const signature = createHmac('sha512', 'test-signer').update(timestamp + '.').update(body).digest('hex')
  const headers = new Headers({ 'Paystack-Signature': `t=${timestamp},v1=whk_test:${signature}` })
  expect(verifyWebhook(headers, body, now)).toBe(true)
  expect(verifyWebhook(headers, body, now + 301_000)).toBe(false)
  expect(verifyWebhook(headers, new TextEncoder().encode('{"event":"charge.success"}'), now)).toBe(false)
})

test('legacy webhook signatures require the configured Paystack key', () => {
  delete process.env.PAYSTACK_WEBHOOK_SECRET
  process.env.PAYSTACK_SECRET_KEY = 'test-key'
  const body = new TextEncoder().encode('{}')
  const signature = createHmac('sha512', 'test-key').update(body).digest('hex')
  expect(verifyWebhook(new Headers({ 'x-paystack-signature': signature }), body)).toBe(true)
  expect(verifyWebhook(new Headers({ 'x-paystack-signature': 'bad' }), body)).toBe(false)
})

test('orders and admin routes require a session', async () => {
  for (const [path, method] of [
    ['/api/orders', 'GET'], ['/api/orders/checkout', 'POST'], ['/api/orders/example', 'GET'],
    ['/api/admin/services', 'GET'], ['/api/admin/services/jamb', 'PATCH'],
  ]) {
    expect((await app.request(path, { method })).status).toBe(401)
  }
})

test('callback and webhook reject malformed references and unsigned events', async () => {
  expect((await app.request('/api/paystack/callback?reference=wrong')).status).toBe(400)
  expect((await app.request('/api/paystack/webhook', { method: 'POST', body: '{}' })).status).toBe(401)
})

test('OpenAPI exposes commerce and existing authentication endpoints', async () => {
  const response = await app.request('/openapi')
  expect(response.status).toBe(200)
  const { paths } = await response.json()
  expect(paths['/api/services'].get).toBeDefined()
  expect(paths['/api/admin/services/{id}'].patch).toBeDefined()
  expect(paths['/api/orders/checkout'].post).toBeDefined()
  expect(paths['/api/orders/{id}/verify'].post).toBeDefined()
  expect(paths['/api/paystack/webhook'].post).toBeDefined()
  expect(paths['/api/auth/get-session'].get).toBeDefined()
})

test('concurrent confirmations queue one email and retain the paid order', async () => {
  const { confirmPayment } = await import('./orders.js')
  const reference = 'EK-12345678-1234-1234-1234-123456789012'
  const order = { id: 'test-order', reference, amountKobo: 300_000, currency: 'NGN', status: 'pending' }
  const readOrder = orderStore.findUnique.mockImplementation(async () => ({ ...order }) as never)
  const readConfirmed = orderStore.findUniqueOrThrow.mockImplementation(async () => ({ ...order }) as never)
  let queued = 0
  const updateOrder = orderStore.updateMany.mockImplementation(async (args: { where: unknown; data: { emailStatus: string } }) => {
    expect(args.where).toEqual({ id: order.id, status: { not: 'paid' } })
    if (order.status === 'paid') return { count: 0 }
    expect(args.data.emailStatus).toBe('queued')
    queued += 1
    order.status = 'paid'
    return { count: 1 }
  })
  const fetchPayment = spyOn(globalThis, 'fetch').mockImplementation(Object.assign(
    async () => Response.json({
      status: true,
      data: { id: 42, status: 'success', reference, amount: 300_000, currency: 'NGN' },
    }),
    { preconnect: fetch.preconnect },
  ))

  try {
    process.env.PAYSTACK_SECRET_KEY = 'test-key'
    const results = await Promise.all([confirmPayment(reference), confirmPayment(reference)])
    expect(results.map(result => result?.status)).toEqual(['paid', 'paid'])
    expect(queued).toBe(1)
    expect((await confirmPayment(reference))?.status).toBe('paid')
    expect(fetchPayment).toHaveBeenCalledTimes(2)
  } finally {
    readOrder.mockRestore()
    readConfirmed.mockRestore()
    updateOrder.mockRestore()
    fetchPayment.mockRestore()
  }
})

test('confirming a paid order sends its queued invite email', async () => {
  const { confirmPayment } = await import('./orders.js')
  const reference = 'EK-12345678-1234-1234-1234-123456789012'
  const order = {
    id: 'mail-order', reference, email: 'buyer@example.com', serviceId: 'neco', status: 'paid',
    emailStatus: 'queued', emailAttempts: 0, emailDueAt: new Date(0),
  }
  const statuses: string[] = []
  const readOrder = orderStore.findUnique.mockImplementation(async () => ({ ...order }) as never)
  const readDue = orderStore.findFirst.mockImplementationOnce(async () => ({ ...order }) as never)
  const updateOrder = orderStore.updateMany.mockImplementation(async (args: { data: { emailStatus?: string } }) => {
    if (args.data.emailStatus) statuses.push(args.data.emailStatus)
    return { count: 1 }
  })
  const config = serviceStore.findUnique.mockResolvedValue({ inviteUrl: 'https://chat.whatsapp.com/example' })
  sendInvite.mockClear()

  try {
    expect((await confirmPayment(reference))?.status).toBe('paid')
    expect(sendInvite).toHaveBeenCalledTimes(1)
    expect(sendInvite.mock.calls[0]).toEqual([expect.objectContaining({ id: order.id }), 'NECO Support', 'https://chat.whatsapp.com/example'] as never)
    expect(statuses).toEqual(['sending', 'sent'])
  } finally {
    readOrder.mockRestore()
    readDue.mockReset()
    updateOrder.mockRestore()
    config.mockReset()
  }
})

test('only the owner can retrieve the paid invite', async () => {
  const { auth } = await import('../lib/auth.js')
  const id = '507f1f77bcf86cd799439011'
  const order = { id, ownerId: 'owner', serviceId: 'jamb', status: 'pending' }
  const session = spyOn(auth.api, 'getSession').mockResolvedValue({ user: { id: 'other' } } as never)
  const readOrder = orderStore.findFirst.mockImplementation(async (args: { where: { ownerId: string } }) =>
    args.where.ownerId === order.ownerId ? { ...order } as never : null)
  const invite = serviceStore.findUnique.mockResolvedValue({
    inviteUrl: 'https://chat.whatsapp.com/example',
  } as never)

  try {
    expect((await app.request('/api/orders/' + id)).status).toBe(404)
    session.mockResolvedValue({ user: { id: 'owner' } } as never)
    const pending = await app.request('/api/orders/' + id)
    expect((await pending.json()).inviteUrl).toBeNull()
    expect(invite).toHaveBeenCalledTimes(0)
    order.status = 'paid'
    const paid = await app.request('/api/orders/' + id)
    expect((await paid.json()).inviteUrl).toBe('https://chat.whatsapp.com/example')
    expect((await app.request('/api/admin/services')).status).toBe(403)
  } finally {
    session.mockRestore()
    readOrder.mockRestore()
    invite.mockRestore()
  }
})

test('checkout rejects a stale total and reuses the saved Paystack URL', async () => {
  const { auth } = await import('../lib/auth.js')
  const session = spyOn(auth.api, 'getSession').mockResolvedValue({
    user: { id: 'buyer', email: 'buyer@example.com' },
  } as never)
  const originalOrigin = process.env.COMMERCE_API_ORIGIN
  let saved: Record<string, unknown> | null = null
  let initializationCalls = 0
  const checkout = {
    serviceId: 'neco', subjectIds: ['english-language', 'economics'],
    plan: 'selected', displayedAmountKobo: 300_000,
    checkoutKey: '5c54a138-824e-4641-9094-5a360b6f88a4',
  }
  const submit = (amount: number) => app.request('/api/orders/checkout', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...checkout, displayedAmountKobo: amount }),
  })
  serviceStore.findUnique.mockResolvedValue(pricing)
  orderStore.findUnique.mockImplementation(async () => saved)
  orderStore.findUniqueOrThrow.mockImplementation(async () => saved)
  orderStore.create.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
    saved = { id: 'test-order', status: 'pending', currency: 'NGN', ...data }
    return saved
  })
  orderStore.updateMany.mockImplementation(async ({ data }: { data: Record<string, unknown> }) => {
    saved = { ...saved, ...data }
    return { count: 1 }
  })
  const paystack = spyOn(globalThis, 'fetch').mockImplementation(Object.assign(
    async (url: Parameters<typeof fetch>[0], init?: RequestInit) => {
      initializationCalls += 1
      expect(url).toBe('https://api.paystack.co/transaction/initialize')
      const payload = JSON.parse(String(init?.body))
      expect(payload).toMatchObject({
        email: 'buyer@example.com', amount: 300_000, currency: 'NGN',
        callback_url: 'https://api.example.com/api/paystack/callback',
      })
      return Response.json({
        status: true,
        data: { authorization_url: 'https://checkout.paystack.com/test', reference: payload.reference },
      })
    },
    { preconnect: fetch.preconnect },
  ))
  try {
    process.env.COMMERCE_API_ORIGIN = 'https://api.example.com'
    process.env.PAYSTACK_SECRET_KEY = 'test-key'
    expect((await submit(1)).status).toBe(409)
    expect(initializationCalls).toBe(0)
    const first = await submit(300_000)
    expect(first.status).toBe(200)
    expect((await first.json()).paymentUrl).toBe('https://checkout.paystack.com/test')
    const replay = await submit(300_000)
    expect((await replay.json()).paymentUrl).toBe('https://checkout.paystack.com/test')
    expect(initializationCalls).toBe(1)
  } finally {
    session.mockRestore()
    paystack.mockRestore()
    serviceStore.findUnique.mockReset()
    orderStore.findUnique.mockReset()
    orderStore.findUniqueOrThrow.mockReset()
    orderStore.create.mockReset()
    orderStore.updateMany.mockReset()
    if (originalOrigin === undefined) delete process.env.COMMERCE_API_ORIGIN
    else process.env.COMMERCE_API_ORIGIN = originalOrigin
  }
})

test('checkout with a lost provider URL reconciles without reinitializing its reference', async () => {
  const { startPayment } = await import('./orders.js')
  const order = {
    id: 'test-order', status: 'pending', reference: 'EK-lost', amountKobo: 300_000,
    currency: 'NGN', paymentUrl: null, initializationUntil: new Date(0),
  }
  let status = order.status
  orderStore.findUniqueOrThrow.mockImplementation(async () => ({ ...order, status }))
  orderStore.updateMany.mockImplementation(async ({ data }: { data: { status?: string } }) => {
    status = data.status ?? status
    return { count: 1 }
  })
  const paystack = spyOn(globalThis, 'fetch').mockImplementation(Object.assign(
    async (url: Parameters<typeof fetch>[0]) => {
      expect(url).toBe('https://api.paystack.co/transaction/verify/EK-lost')
      return Response.json({ status: true, data: {
        id: 42, status: 'ongoing', reference: order.reference, amount: order.amountKobo, currency: order.currency,
      } })
    },
    { preconnect: fetch.preconnect },
  ))
  try {
    process.env.PAYSTACK_SECRET_KEY = 'test-key'
    expect((await startPayment(order as never)).status).toBe('initialization_failed')
    expect(paystack).toHaveBeenCalledTimes(1)
  } finally {
    paystack.mockRestore()
    orderStore.findUniqueOrThrow.mockReset()
    orderStore.updateMany.mockReset()
  }
})

test('public pages and all subject pickers have independent HTML URLs', async () => {
  for (const [url, heading] of [
    ['/', 'YOUR SUCCESS STARTS HERE.'], ['/practice', 'Practice Questions'],
    ['/practice/english', 'English Language'], ['/registration-guidance', 'Mistakes to avoid'],
    ['/exam-updates', 'Proposed 2027 timetable'], ['/services', 'Examination Services'], ['/about', 'About Us'],
    ['/cards', 'Scratch Cards and Tokens'], ['/contact', 'Contact'],
    ['/services/waec', 'WAEC Support'], ['/services/neco', 'NECO Support'],
    ['/services/jamb', 'JAMB Support'], ['/services/midnight', 'Midnight Papers'],
  ]) {
    const response = await app.request(url)
    expect(response.status).toBe(200)
    const body = await response.text()
    expect(body.startsWith('<!doctype html>')).toBe(true)
    expect(body).toContain(heading)
  }
  expect((await app.request('/services/unknown')).status).toBe(404)
  expect((await app.request('/study-resources')).headers.get('Location')).toBe('/practice')
  for (const url of ['/assets/site.css', '/assets/site.js', '/assets/exam-king.jpg', '/assets/htmx.min.js']) {
    expect((await app.request(url)).status).toBe(200)
  }
})

test('subject pricing returns a fragment to htmx and a full page to standard forms', async () => {
  serviceStore.findUnique.mockResolvedValue(pricing)
  const submit = (serviceId: string, subjectIds: string[], enhanced: boolean) => app.request(
    `/services/${serviceId}/quote`,
    { method: 'POST', headers: enhanced ? { 'HX-Request': 'true' } : {},
      body: new URLSearchParams(subjectIds.map(id => ['subjectId', id])) },
  )
  try {
    const quote = await (await submit('jamb', jamb, true)).text()
    expect(quote.startsWith('<div id="quote"')).toBe(true)
    expect(quote).toContain('4-subject package')
    expect(quote).not.toContain('Bundle')
    expect(quote).not.toContain('selected subjects')
    const fallback = await (await submit('midnight', ['english-language'], false)).text()
    expect(fallback.startsWith('<!doctype html>')).toBe(true)
    expect(fallback).toContain('1 selected subject')
    expect(fallback).not.toContain('Bundle')
  } finally {
    serviceStore.findUnique.mockReset()
  }
})

test('web checkout preserves the chosen plan through sign-in and reconfirms a changed price', async () => {
  const { auth } = await import('../lib/auth.js')
  const secret = process.env.BETTER_AUTH_SECRET
  const apiOrigin = process.env.COMMERCE_API_ORIGIN
  const origin = new URL(process.env.BETTER_AUTH_URL || 'http://localhost').origin
  const session = spyOn(auth.api, 'getSession').mockResolvedValue(null)
  const subjects = new URLSearchParams([['subjectId', 'english-language'], ['subjectId', 'economics']])
  const cookieOf = (response: Response) => response.headers.getSetCookie()[0]?.split(';')[0] ?? ''
  const post = (path: string, body: URLSearchParams, cookie = '') => app.request(origin + path, {
    method: 'POST', headers: { Origin: origin, Cookie: cookie }, body,
  })
  const order = {
    id: '507f1f77bcf86cd799439011', serviceId: 'neco', plan: 'bundle', amountKobo: 700_000,
    subjectIds: ['english-language', 'economics'], status: 'pending',
    paymentUrl: 'https://checkout.paystack.com/test',
  }
  try {
    process.env.BETTER_AUTH_SECRET = 'example-draft-test-secret-length-32'
    process.env.COMMERCE_API_ORIGIN = origin
    serviceStore.findUnique.mockResolvedValue(pricing)
    const created = await post('/services/neco/draft', subjects)
    expect(created.status).toBe(303)
    const reviewPath = created.headers.get('Location') ?? ''
    expect(reviewPath).toMatch(/^\/checkout\//)
    const cookie = cookieOf(created)
    expect(created.headers.getSetCookie()[0]).toContain('HttpOnly')
    expect((await app.request(origin + reviewPath)).headers.get('Location')).toBe('/services')
    expect((await app.request(origin + reviewPath, { method: 'POST', headers: { Origin: 'https://other.example' } })).status).toBe(403)

    const bundle = new URLSearchParams({ plan: 'bundle' })
    const login = await post(reviewPath, bundle, cookie)
    expect(login.headers.get('Location')).toBe('/sign-in?next=' + encodeURIComponent(reviewPath))
    const saved = cookieOf(login)
    const review = await app.request(origin + reviewPath, { headers: { Cookie: saved } })
    expect(await review.text()).toMatch(/value="bundle" checked/)
    expect(review.headers.get('Cache-Control')).toBe('private, no-store')

    session.mockResolvedValue({ user: { id: 'buyer', email: 'buyer@example.com' } } as never)
    orderStore.findUnique.mockResolvedValue(null)
    serviceStore.findUnique.mockResolvedValue({ ...pricing, bundleKobo: 700_000 })
    const changed = await post(reviewPath, bundle, saved)
    expect(changed.status).toBe(409)
    expect(await changed.text()).toContain('Prices changed')
    expect(orderStore.create).not.toHaveBeenCalled()
    orderStore.findUnique.mockResolvedValue(order)
    const confirmed = await post(reviewPath, bundle, cookieOf(changed))
    expect(confirmed.status).toBe(303)
    expect(confirmed.headers.get('Location')).toBe(order.paymentUrl)
  } finally {
    session.mockRestore()
    serviceStore.findUnique.mockReset()
    orderStore.findUnique.mockReset()
    if (secret === undefined) delete process.env.BETTER_AUTH_SECRET
    else process.env.BETTER_AUTH_SECRET = secret
    if (apiOrigin === undefined) delete process.env.COMMERCE_API_ORIGIN
    else process.env.COMMERCE_API_ORIGIN = apiOrigin
  }
})

test('web order status and callback keep paid invites scoped to the signed-in owner', async () => {
  const { auth } = await import('../lib/auth.js')
  const session = spyOn(auth.api, 'getSession').mockResolvedValue(null)
  const id = '507f1f77bcf86cd799439011'
  const reference = 'EK-12345678-1234-1234-1234-123456789012'
  const origin = new URL(process.env.BETTER_AUTH_URL || process.env.COMMERCE_API_ORIGIN || 'http://localhost').origin
  const order = { id, reference, serviceId: 'jamb', amountKobo: 300_000, status: 'paid', subjectLabels: ['English Language'] }
  const path = '/orders/' + id
  const oldReturn = process.env.COMMERCE_RETURN_URL
  orderStore.findFirst.mockImplementation(async (args: { where: { ownerId: string } }) =>
    args.where.ownerId === 'buyer' ? order : null)
  orderStore.findUnique.mockResolvedValue(order)
  serviceStore.findUnique.mockResolvedValue({ inviteUrl: 'https://chat.whatsapp.com/example' })
  try {
    delete process.env.COMMERCE_RETURN_URL
    const callback = await app.request(origin + '/api/paystack/callback?reference=' + reference, { headers: { Accept: 'text/html' } })
    expect(callback.headers.get('Location')).toBe(path)
    const anonymous = await app.request(origin + path)
    expect(anonymous.headers.get('Location')).toBe('/sign-in?next=' + encodeURIComponent(path))
    expect((await anonymous.text()).includes('chat.whatsapp.com')).toBe(false)

    session.mockResolvedValue({ user: { id: 'other' } } as never)
    expect((await app.request(origin + path)).status).toBe(404)
    session.mockResolvedValue({ user: { id: 'buyer' } } as never)
    const status = await app.request(origin + path + '/verify', {
      method: 'POST', headers: { Origin: origin, 'HX-Request': 'true' },
    })
    expect(status.headers.get('Cache-Control')).toBe('private, no-store')
    const fragment = await status.text()
    expect(fragment.startsWith('<div')).toBe(true)
    expect(fragment).toContain('hx-history="false"')
    expect(fragment).toContain('https://chat.whatsapp.com/example')
  } finally {
    session.mockRestore()
    orderStore.findFirst.mockReset()
    orderStore.findUnique.mockReset()
    serviceStore.findUnique.mockReset()
    if (oldReturn === undefined) delete process.env.COMMERCE_RETURN_URL
    else process.env.COMMERCE_RETURN_URL = oldReturn
  }
})

test('checkout preserves subjects and explains an Atlas outage without showing prices', async () => {
  const { Prisma } = await import('../generated/prisma/client.js')
  serviceStore.findUnique.mockRejectedValue(new Prisma.PrismaClientKnownRequestError(
    'Server selection timeout: No available servers',
    { code: 'P2010', clientVersion: '6.19.3' },
  ))
  const origin = new URL(process.env.BETTER_AUTH_URL || process.env.COMMERCE_API_ORIGIN || 'http://localhost').origin
  const submit = (action: string, hx: boolean) => app.request(origin + '/services/neco/' + action, {
    method: 'POST',
    headers: hx ? { Origin: origin, 'HX-Request': 'true' } : { Origin: origin },
    body: new URLSearchParams({ subjectId: 'english-language' }),
  })

  try {
    const fragment = await submit('quote', true)
    expect(fragment.status).toBe(200)
    expect(await fragment.text()).toContain('Pricing is temporarily unavailable')
    const draft = await submit('draft', false)
    expect(draft.status).toBe(503)
    expect(draft.headers.getSetCookie()).toEqual([])
    expect(await draft.text()).toMatch(/value="english-language" checked/)
  } finally {
    serviceStore.findUnique.mockReset()
  }
})

test('JAMB checks the selection before looking up pricing and distinguishes missing prices', async () => {
  serviceStore.findUnique.mockReset()
  serviceStore.findUnique.mockResolvedValue(null)
  const submit = (subjectIds: string[]) => app.request('/services/jamb/quote', {
    method: 'POST', headers: { 'HX-Request': 'true' },
    body: new URLSearchParams(subjectIds.map(id => ['subjectId', id])),
  })

  try {
    const excess = await submit([...jamb, 'mathematics'])
    expect(await excess.text()).toContain('Choose exactly four subjects')
    expect(serviceStore.findUnique).not.toHaveBeenCalled()
    const valid = await submit(jamb)
    expect(await valid.text()).toContain('Pricing has not been set')
    const page = await app.request('/services/jamb')
    expect(await page.text()).toContain('data-subject-limit="4"')
  } finally {
    serviceStore.findUnique.mockReset()
  }
})

test('an admin can activate JAMB with the default package price and no per-subject price', async () => {
  const { auth } = await import('../lib/auth.js')
  const session = spyOn(auth.api, 'getSession').mockResolvedValue({ user: { id: 'jamb-admin', role: 'admin' } } as never)
  const inviteUrl = 'https://chat.whatsapp.com/example'
  const submit = (config: object) => app.request('/api/admin/services/jamb', {
    method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(config),
  })
  try {
    serviceStore.findUnique.mockResolvedValue(null)
    serviceStore.upsert.mockImplementation(async ({ create }) => create)
    expect((await submit({ inviteUrl, perSubjectKobo: 100 })).status).toBe(400)
    const saved = await submit({ inviteUrl })
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({ id: 'jamb', inviteUrl, bundleKobo: 4_500_000, perSubjectKobo: null })
  } finally {
    session.mockRestore()
    serviceStore.findUnique.mockReset()
    serviceStore.upsert.mockReset()
  }
})

test('frontend admin pages and form mutations require the admin role', async () => {
  const { auth } = await import('../lib/auth.js')
  const session = spyOn(auth.api, 'getSession').mockResolvedValue(null)
  const origin = new URL(process.env.BETTER_AUTH_URL || process.env.COMMERCE_API_ORIGIN || 'http://localhost').origin
  const send = (path: string, post = false, requestOrigin = origin) => app.request(origin + path, post ? {
    method: 'POST', headers: { Origin: requestOrigin },
    body: new URLSearchParams({ bundleNaira: '45000', inviteUrl: 'https://chat.whatsapp.com/example' }),
  } : undefined)

  try {
    const anonymous = await send('/admin')
    expect(anonymous.status).toBe(303)
    expect(anonymous.headers.get('Location')).toBe('/sign-in?next=%2Fadmin%2Fservices')
    for (const role of [undefined, 'user']) {
      session.mockResolvedValue({ user: { id: 'customer', role } } as never)
      expect((await send('/admin/services')).status).toBe(403)
      expect((await send('/admin/services/jamb', true)).status).toBe(403)
      expect((await send('/api/admin/services')).status).toBe(403)
    }
    expect(serviceStore.findMany).not.toHaveBeenCalled()
    expect(serviceStore.upsert).not.toHaveBeenCalled()

    session.mockResolvedValue({ user: { id: 'administrator', role: 'admin' } } as never)
    serviceStore.findMany.mockResolvedValue([{ id: 'jamb', bundleKobo: 4_500_000, inviteUrl: 'https://chat.whatsapp.com/example' }])
    const page = await send('/admin/services')
    expect(page.status).toBe(200)
    expect(page.headers.get('Cache-Control')).toBe('private, no-store')
    expect(await page.text()).toContain('value="45000"')
    expect((await send('/admin/services/jamb', true, 'https://other.example')).status).toBe(403)
    serviceStore.findUnique.mockResolvedValue(null)
    serviceStore.upsert.mockImplementation(async ({ create }) => create)
    expect((await send('/admin/services/jamb', true)).headers.get('Location')).toBe('/admin/services?saved=jamb')
  } finally {
    session.mockRestore()
    serviceStore.findMany.mockReset()
    serviceStore.findUnique.mockReset()
    serviceStore.upsert.mockReset()
  }
})
