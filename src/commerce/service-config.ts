import * as v from 'valibot'
import { db } from '../lib/db.js'
import { catalog, jambPackageKobo, type ServiceId } from './catalog.js'

const amount = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(Math.floor(2147483647 / 9)))
const configSchema = v.strictObject({
  perSubjectKobo: v.optional(v.nullable(amount)),
  bundleKobo: v.optional(v.nullable(amount)),
  inviteUrl: v.optional(v.pipe(v.string(), v.regex(/^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9_-]+$/))),
})

export async function saveServiceConfig(id: ServiceId, inputValue: unknown) {
  const input = v.safeParse(configSchema, inputValue)
  if (!input.success || Object.keys(input.output).length === 0) {
    return { status: 400 as const, body: { error: 'Invalid service configuration' } }
  }
  const changes = input.output
  if (changes.bundleKobo !== undefined && catalog[id].bundle !== (changes.bundleKobo !== null)) {
    return { status: 400 as const, body: { error: 'Bundle price does not match the service plans' } }
  }
  if (changes.perSubjectKobo !== undefined && catalog[id].plans.includes('selected') !== (changes.perSubjectKobo !== null)) {
    return { status: 400 as const, body: { error: 'Per-subject price does not match the service plans' } }
  }
  const current = await db.serviceConfig.findUnique({ where: { id } })
  const perSubjectKobo = id === 'jamb' ? null : changes.perSubjectKobo ?? current?.perSubjectKobo ?? null
  const bundleKobo = changes.bundleKobo === undefined ? current?.bundleKobo ?? (id === 'jamb' ? jambPackageKobo : null) : changes.bundleKobo
  const inviteUrl = changes.inviteUrl ?? current?.inviteUrl
  if ((id !== 'jamb' && !perSubjectKobo) || !inviteUrl || catalog[id].bundle !== (bundleKobo !== null)) {
    return { status: 400 as const, body: { error: 'Provide prices and the group invite to configure this service' } }
  }
  const saved = await db.serviceConfig.upsert({
    where: { id }, create: { id, perSubjectKobo, bundleKobo, inviteUrl }, update: { ...changes, ...(id === 'jamb' && { perSubjectKobo: null, bundleKobo }) },
  })
  return { status: 200 as const, body: saved }
}
