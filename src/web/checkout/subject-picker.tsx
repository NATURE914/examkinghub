import { catalog, type getPlanOptions, type ServiceId } from '../../commerce/catalog'
import { Layout } from '../layout'

import { formatKobo } from '../money'

export function Quote({ options, message }: { options?: ReturnType<typeof getPlanOptions>; message?: string }) {
  return <div id="quote" class="quote" aria-live="polite">
    {message && <p>{message}</p>}
    {options && <dl>
      <div><dt>{options.subjectLabels.length} selected {options.subjectLabels.length === 1 ? 'subject' : 'subjects'}</dt><dd>{formatKobo(options.options.selected ?? 0)}</dd></div>
      {options.options.bundle !== undefined && <div><dt>Bundle</dt><dd>{formatKobo(options.options.bundle)}</dd></div>}
    </dl>}
  </div>
}

export function SubjectPage({ id, selected = [], options, message }: {
  id: ServiceId; selected?: string[]; options?: ReturnType<typeof getPlanOptions>; message?: string
}) {
  const service = catalog[id]
  const path = `/services/${id}/quote`
  return <Layout title={service.label} active="/services"><section class="wrap page">
    <a class="back-link" href="/services">← All services</a>
    <div class="page-heading"><h1>{service.label}</h1>
      <p>{id === 'jamb' ? 'Choose exactly four subjects, including English Language.' : 'Choose up to nine subjects.'}</p>
    </div>
    <form method="post" action={`/services/${id}/draft`} hx-post={path} hx-trigger="change" hx-target="#quote" hx-swap="outerHTML" hx-sync="this:replace">
      <fieldset><legend class="sr-only">Choose subjects</legend><div class="subject-grid">
        {service.subjects.map(subject => <label class="subject"><input type="checkbox" name="subjectId" value={subject.id} checked={selected.includes(subject.id)} />{subject.label}</label>)}
      </div></fieldset>
      <Quote options={options} message={options ? undefined : message ?? 'Select your subjects to see pricing.'} />
      <button class="button" type="submit">Continue</button>
    </form>
  </section></Layout>
}
