import { Hono } from 'hono'
import { commerceOperation } from './docs.js'
import { db } from '../lib/db.js'
import { getSession, isAdmin } from './access.js'
import { catalog, serviceIds } from './catalog.js'
import { saveServiceConfig } from './service-config.js'

export const catalogRoutes = new Hono()
  .get('/api/services', commerceOperation('Catalog', 'List services, subject rules, and public pricing', { 200: 'Service catalog' }), async c => {
    const configs = await db.serviceConfig.findMany({
      select: { id: true, perSubjectKobo: true, bundleKobo: true },
    })
    return c.json(serviceIds.map(id => {
      const config = configs.find(config => config.id === id)
      const pricing = config && id === 'jamb' ? { ...config, perSubjectKobo: null } : config ?? null
      return { id, ...catalog[id], pricing }
    }))
  })
  .use('/api/admin/*', async (c, next) => {
    const session = await getSession(c)
    if (!session) return c.json({ error: 'Sign in required' }, 401)
    if (!isAdmin(session.user)) return c.json({ error: 'Admin access required' }, 403)
    await next()
  })
  .get('/api/admin/services', commerceOperation('Admin', 'List private service configurations', { 200: 'Configurations', 401: 'Sign in required', 403: 'Admin access required' }), async c => {
    c.header('Cache-Control', 'private, no-store')
    return c.json(await db.serviceConfig.findMany())
  })
  .patch('/api/admin/services/:id', commerceOperation('Admin', 'Configure pricing and a WhatsApp invite', {
    200: 'Saved configuration', 400: 'Invalid configuration', 401: 'Sign in required', 403: 'Admin access required', 404: 'Unknown service',
  }, { type: 'object', properties: {
    perSubjectKobo: { type: 'integer', nullable: true }, bundleKobo: { type: 'integer', nullable: true }, inviteUrl: { type: 'string', format: 'uri' },
  } }, [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }]), async c => {
    const id = serviceIds.find(id => id === c.req.param('id'))
    if (!id) return c.json({ error: 'Unknown service' }, 404)
    const result = await saveServiceConfig(id, await c.req.json().catch(() => null))
    c.header('Cache-Control', 'private, no-store')
    return c.json(result.body, result.status)
  })
