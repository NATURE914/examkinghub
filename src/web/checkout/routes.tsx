import { Hono } from 'hono'
import type { Context } from 'hono'
import { getSession } from '../../commerce/access.js'
import { getPlanOptions, getSelectedSubjects, serviceIds, type ServiceId } from '../../commerce/catalog.js'
import { checkoutOrder } from '../../commerce/checkout.js'
import { db } from '../../lib/db.js'
import { Prisma } from '../../generated/prisma/client.js'
import { privatePage, sameOrigin, signInPath } from '../browser.js'
import { createDraft, readDraft, saveDraft } from './draft.js'
import { Review } from './review.js'
import { Quote, SubjectPage } from './subject-picker.js'

async function getQuote(c: Context, id: ServiceId) {
  const body = await c.req.parseBody({ all: true })
  const selected = [body.subjectId ?? []].flat().filter((value): value is string => typeof value === 'string')
  if (!getSelectedSubjects(id, selected)) {
    const message = id === 'jamb' ? 'Choose exactly four subjects, including English Language.' : 'Choose one to nine subjects.'
    return { selected, options: null, message }
  }
  let pricing
  try {
    pricing = await db.serviceConfig.findUnique({
      where: { id }, select: { perSubjectKobo: true, bundleKobo: true },
    })
  } catch (error) {
    const code = error instanceof Prisma.PrismaClientKnownRequestError ? error.code
      : error instanceof Prisma.PrismaClientInitializationError ? error.errorCode : undefined
    const selectionTimeout = (error instanceof Prisma.PrismaClientKnownRequestError ||
      error instanceof Prisma.PrismaClientInitializationError) &&
      /server selection (?:timeout|timed out)/i.test(error.message)
    if (!selectionTimeout && code !== 'P1001' && code !== 'P1002' && code !== 'P1017') throw error

    console.warn('Could not load checkout pricing: database unavailable', { serviceId: id, code })
    return { selected, options: null, message: 'Pricing is temporarily unavailable. Please try again shortly.', unavailable: true }
  }
  const options = pricing ? getPlanOptions(id, selected, pricing) : null
  const message = options ? undefined : 'Pricing has not been set for this service yet.'
  return { selected, options, message }
}

export const checkoutRoutes = new Hono()
  .get('/services/:serviceId', c => {
    const id = serviceIds.find(id => id === c.req.param('serviceId'))
    if (!id) return c.notFound()
    return c.html(<SubjectPage id={id} />)
  })
  .post('/services/:serviceId/quote', async c => {
    const id = serviceIds.find(id => id === c.req.param('serviceId'))
    if (!id) return c.notFound()
    const quote = await getQuote(c, id)
    c.header('Vary', 'HX-Request')
    if (c.req.header('HX-Request') === 'true') return c.html(<Quote packageOnly={id === 'jamb'} {...quote} />)
    return c.html(<SubjectPage id={id} {...quote} />, quote.unavailable ? 503 : 200)
  })
  .post('/services/:serviceId/draft', async c => {
    if (!sameOrigin(c)) return c.text('Invalid form origin', 403)
    const id = serviceIds.find(id => id === c.req.param('serviceId'))
    if (!id) return c.notFound()
    const quote = await getQuote(c, id)
    if (!quote.options) return c.html(<SubjectPage id={id} {...quote} />, quote.unavailable ? 503 : 400)
    const draft = createDraft(id, quote.selected, quote.options.options)
    privatePage(c)
    await saveDraft(c, draft)
    return c.redirect('/checkout/' + draft.id, 303)
  })
  .use('/checkout/*', async (c, next) => {
    privatePage(c)
    await next()
  })
  .get('/checkout/:id', async c => {
    const draft = await readDraft(c, c.req.param('id'))
    return draft ? c.html(<Review draft={draft} />) : c.redirect('/services')
  })
  .get('/checkout/:id/subjects', async c => {
    const draft = await readDraft(c, c.req.param('id'))
    return draft ? c.html(<SubjectPage id={draft.serviceId} selected={draft.subjectIds} />) : c.redirect('/services')
  })
  .post('/checkout/:id', async c => {
    if (!sameOrigin(c)) return c.text('Invalid form origin', 403)
    const draft = await readDraft(c, c.req.param('id'))
    if (!draft) return c.redirect('/services', 303)

    const { plan } = await c.req.parseBody()
    if ((plan !== 'selected' && plan !== 'bundle') || draft.options[plan] === undefined) {
      return c.html(<Review draft={draft} message="Choose an available plan." />, 400)
    }

    const session = await getSession(c)
    if (!session) {
      await saveDraft(c, { ...draft, preferredPlan: plan })
      return c.redirect(signInPath('/checkout/' + draft.id), 303)
    }

    const result = await checkoutOrder({
      serviceId: draft.serviceId, subjectIds: draft.subjectIds, plan,
      displayedAmountKobo: draft.options[plan], checkoutKey: draft.keys[plan],
    }, session.user.id, session.user.email)

    if (result.status === 200) return c.redirect(result.body.paymentUrl ?? '/orders/' + result.body.orderId, 303)
    if (result.status === 409 && result.body.options) {
      const fresh = createDraft(draft.serviceId, draft.subjectIds, result.body.options)
      const revised = { ...fresh, id: draft.id }
      revised.preferredPlan = plan
      for (const option of ['selected', 'bundle'] as const) {
        if (fresh.options[option] === draft.options[option]) revised.keys[option] = draft.keys[option]
      }
      await saveDraft(c, revised)
      return c.html(<Review draft={revised} message="Prices changed. Review the updated total to continue." />, 409)
    }
    const message = result.status === 202 ? 'Payment is being prepared. Try again in a moment.' : result.body.error
    return c.html(<Review draft={{ ...draft, preferredPlan: plan }} message={message} />, result.status)
  })
