import { Hono } from 'hono'
import { getSession, isAdmin } from '../../commerce/access.js'
import { catalog, serviceIds } from '../../commerce/catalog.js'
import { saveServiceConfig } from '../../commerce/service-config.js'
import { db } from '../../lib/db.js'
import { privatePage, sameOrigin, signInPath } from '../browser.js'
import { Layout } from '../layout.js'
import { AdminServices } from './services.js'

function nairaToKobo(value: unknown) {
  if (typeof value !== 'string' || !/^\d+(?:\.\d{1,2})?$/.test(value)) return undefined
  const [naira, fraction = ''] = value.split('.')
  return Number(naira) * 100 + Number(fraction.padEnd(2, '0'))
}

export const webAdminRoutes = new Hono()
  .use('/admin/*', async (c, next) => {
    privatePage(c)
    const session = await getSession(c)
    if (!session) return c.redirect(signInPath('/admin/services'), 303)
    if (!isAdmin(session.user)) {
      return c.html(<Layout title="Access denied"><section class="wrap page reading">
        <h1>Access denied</h1><p>This page is available to administrators.</p>
      </section></Layout>, 403)
    }
    if (c.req.method === 'POST' && !sameOrigin(c)) return c.text('Invalid form origin', 403)
    await next()
  })
  .get('/admin', c => c.redirect('/admin/services'))
  .get('/admin/services', async c => {
    const saved = serviceIds.find(id => id === c.req.query('saved'))
    return c.html(<AdminServices configs={await db.serviceConfig.findMany()} saved={saved && catalog[saved].label} />)
  })
  .post('/admin/services/:id', async c => {
    const id = serviceIds.find(id => id === c.req.param('id'))
    if (!id) return c.notFound()
    const form = await c.req.parseBody()
    const perSubjectKobo = id === 'jamb' ? null : nairaToKobo(form.perSubjectNaira)
    const bundleKobo = catalog[id].bundle ? nairaToKobo(form.bundleNaira) : null
    const result = perSubjectKobo === undefined || bundleKobo === undefined
      ? { status: 400 as const, body: { error: 'Enter a valid price for each plan.' } }
      : await saveServiceConfig(id, { perSubjectKobo, bundleKobo, inviteUrl: form.inviteUrl })
    if (result.status === 400) {
      return c.html(<AdminServices configs={await db.serviceConfig.findMany()} error={result.body.error} />, 400)
    }
    return c.redirect('/admin/services?saved=' + id, 303)
  })
