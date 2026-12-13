import { catalog } from '../../commerce/catalog.js'
import { Layout } from '../layout.js'
import { formatKobo } from '../money.js'
import type { Draft } from './draft.js'

export function Review({ draft, message }: { draft: Draft; message?: string }) {
  const service = catalog[draft.serviceId]
  const subjects = service.subjects.filter(subject => draft.subjectIds.includes(subject.id))
  return <Layout title="Review your order" active="/services"><section class="wrap page checkout-page" hx-history="false">
    <a class="back-link" href={`/checkout/${draft.id}/subjects`}>← Back to subjects</a>
    <div class="checkout-panel">
      <h1>{draft.serviceId === 'jamb' ? 'Review your package' : 'Choose your plan'}</h1>
      <p class="checkout-subtitle">{service.label} · {subjects.map(subject => subject.label).join(', ')}</p>
      {message && <p class="form-message" role="alert">{message}</p>}
      <form method="post" action={`/checkout/${draft.id}`}>
        <fieldset class="plan-list">
          <legend class="sr-only">Payment plan</legend>
          {(['selected', 'bundle'] as const).map(plan => {
            const amount = draft.options[plan]
            if (amount === undefined) return null
            return <label class="plan-option">
              <input type="radio" name="plan" value={plan} checked={draft.preferredPlan === plan} required />
              <span>{plan === 'selected' ? `${subjects.length} selected ${subjects.length === 1 ? 'subject' : 'subjects'}` : draft.serviceId === 'jamb' ? '4-subject package' : 'Bundle'}</span>
              <strong>{formatKobo(amount)}</strong>
            </label>
          })}
        </fieldset>
        <button class="button full-button">Continue to payment</button>
      </form>
    </div>
  </section></Layout>
}
