import { catalog, type Plan } from '../../commerce/catalog.js'
import { Layout } from '../layout.js'
import { formatKobo } from '../money.js'
import type { Draft } from './draft.js'

export function planDescription(draft: Pick<Draft, 'serviceId' | 'options'>, plan: Plan, count: number) {
  const { max } = catalog[draft.serviceId]
  if (draft.serviceId === 'jamb') return 'One price for the 4 subjects required for UTME. Pay to join the VIP group.'
  if (plan === 'selected') {
    const perSubject = (draft.options.selected ?? 0) / Math.max(count, 1)
    return `${formatKobo(perSubject)} per subject. Pay to join the VIP group.`
  }
  const bundle = draft.options.bundle ?? 0
  const perSubject = draft.options.selected !== undefined ? draft.options.selected / Math.max(count, 1) : 0
  // The first subject count at which paying per subject would cost more than the bundle.
  const cheaperFrom = perSubject > 0 ? Math.floor(bundle / perSubject) + 1 : 0
  return `Up to ${max} subjects at one flat price.` +
    (cheaperFrom > 1 && cheaperFrom <= max ? ` Cheaper from ${cheaperFrom} subjects up.` : '')
}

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
              <span class="plan-text">
                <b>{plan === 'selected' ? `${subjects.length} selected ${subjects.length === 1 ? 'subject' : 'subjects'}` : draft.serviceId === 'jamb' ? '4-subject package' : 'Bundle'}</b>
                <small>{planDescription(draft, plan, subjects.length)}</small>
              </span>
              <strong>{formatKobo(amount)}</strong>
            </label>
          })}
        </fieldset>
        <button class="button full-button">Continue to payment</button>
      </form>
    </div>
  </section></Layout>
}
