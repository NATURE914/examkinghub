import { catalog, type getPlanOptions, type ServiceId } from '../../commerce/catalog.js'
import { Layout } from '../layout.js'

import { formatKobo } from '../money.js'
import { Icon, subjectIcons } from '../components/icons.js'

export function Quote({ options, message, packageOnly = false }: { options?: ReturnType<typeof getPlanOptions>; message?: string; packageOnly?: boolean }) {
  return <div id="quote" class="quote" aria-live="polite">
    {message && <p>{message}</p>}
    {options && <dl>
      {options.options.selected !== undefined && <div><dt>{options.subjectLabels.length} selected {options.subjectLabels.length === 1 ? 'subject' : 'subjects'}</dt><dd>{formatKobo(options.options.selected)}</dd></div>}
      {options.options.bundle !== undefined && <div><dt>{packageOnly ? '4-subject package' : 'Bundle'}</dt><dd>{formatKobo(options.options.bundle)}</dd></div>}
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
    <script src="/assets/subject-picker.js" defer></script>
    <form data-subject-limit={service.max} method="post" action={`/services/${id}/draft`} hx-post={path} hx-trigger="change" hx-target="#quote" hx-swap="outerHTML" hx-sync="this:replace">
      <fieldset><legend class="sr-only">Choose subjects</legend><div class="subject-grid">
        {service.subjects.map(subject => <label class="subject">
          <input type="checkbox" name="subjectId" value={subject.id} checked={selected.includes(subject.id)} />
          <span class="tick" aria-hidden="true">✓</span>
          <Icon paths={subjectIcons[subject.label] ?? ''} />
          <span class="subject-name">{subject.label}</span>
        </label>)}
      </div></fieldset>
      <p class="subject-count" data-subject-count="" aria-live="polite">{selected.length} of {service.max} subjects selected</p>
      <Quote packageOnly={id === 'jamb'} options={options} message={options ? undefined : message ?? 'Select your subjects to see pricing.'} />
      <button class="button" type="submit">Continue</button>
    </form>
  </section></Layout>
}
