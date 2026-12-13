import { catalog, jambPackageKobo, serviceIds } from '../../commerce/catalog.js'
import type { ServiceConfig } from '../../generated/prisma/client.js'
import { Layout } from '../layout.js'

export function AdminServices({ configs, saved, error }: {
  configs: ServiceConfig[]; saved?: string; error?: string
}) {
  return <Layout title="Service pricing"><section class="wrap page orders-page" hx-history="false">
    <div class="orders-heading"><h1>Service pricing</h1><form method="post" action="/sign-out"><button class="button button-secondary">Sign out</button></form></div>
    {saved && <p class="form-message" role="status">{saved} saved.</p>}
    {error && <p class="form-message" role="alert">{error}</p>}
    {serviceIds.map(id => {
      const service = catalog[id]
      const config = configs.find(item => item.id === id)
      return <form class="checkout-panel account-form" action={`/admin/services/${id}`} method="post">
        <h2>{service.label}</h2>
        {service.plans.includes('selected') && <label>Per-subject price (₦)
          <input name="perSubjectNaira" type="number" min=".01" step=".01" required value={config?.perSubjectKobo != null ? config.perSubjectKobo / 100 : undefined} />
        </label>}
        {service.bundle && <label>{id === 'jamb' ? 'Four-subject package price (₦)' : 'Bundle price (₦)'}
          <input name="bundleNaira" type="number" min=".01" step=".01" required value={(config?.bundleKobo ?? (id === 'jamb' ? jambPackageKobo : 0)) / 100 || undefined} />
        </label>}
        <label>WhatsApp group invite<input name="inviteUrl" type="url" required value={config?.inviteUrl} /></label>
        <button class="button">Save {service.label}</button>
      </form>
    })}
  </section></Layout>
}
