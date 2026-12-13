import { Hono } from 'hono'
import { commerceOperation } from './docs'
import * as v from 'valibot'
import { db } from '../lib/db'
import { getSession, isAdmin } from './access'
import { catalog, jambPackageKobo, serviceIds } from './catalog'

const amount = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(Math.floor(2147483647 / 9)))
const configSchema = v.strictObject({
  perSubjectKobo: v.optional(v.nullable(amount)),
  bundleKobo: v.optional(v.nullable(amount)),
  inviteUrl: v.optional(v.pipe(v.string(), v.regex(/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]+$/))),
})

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
  .use('/api/admin/services/*', async (c, next) => {
    const session = await getSession(c)
    if (!session) return c.json({ error: 'Sign in required' }, 401)
    if (!isAdmin(session.user.id)) return c.json({ error: 'Admin access required' }, 403)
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
    const input = v.safeParse(configSchema, await c.req.json().catch(() => null))
    if (!input.success || Object.keys(input.output).length === 0) {
      return c.json({ error: 'Invalid service configuration' }, 400)
    }
    const changes = input.output
    if (changes.bundleKobo !== undefined && catalog[id].bundle !== (changes.bundleKobo !== null)) {
      return c.json({ error: 'Bundle price does not match the service plans' }, 400)
    }
    if (changes.perSubjectKobo !== undefined && catalog[id].plans.includes('selected') !== (changes.perSubjectKobo !== null)) {
      return c.json({ error: 'Per-subject price does not match the service plans' }, 400)
    }
    const current = await db.serviceConfig.findUnique({ where: { id } })
    const perSubjectKobo = id === 'jamb' ? null : changes.perSubjectKobo ?? current?.perSubjectKobo ?? null
    const bundleKobo = changes.bundleKobo === undefined ? current?.bundleKobo ?? (id === 'jamb' ? jambPackageKobo : null) : changes.bundleKobo
    const inviteUrl = changes.inviteUrl ?? current?.inviteUrl
    if ((id !== 'jamb' && !perSubjectKobo) || !inviteUrl || catalog[id].bundle !== (bundleKobo !== null)) {
      return c.json({ error: 'Provide prices and the group invite to configure this service' }, 400)
    }
    c.header('Cache-Control', 'private, no-store')
    return c.json(await db.serviceConfig.upsert({
      where: { id }, create: { id, perSubjectKobo, bundleKobo, inviteUrl }, update: { ...changes, ...(id === 'jamb' && { perSubjectKobo: null, bundleKobo }) },
    }))
  })
