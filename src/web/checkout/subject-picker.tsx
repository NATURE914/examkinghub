import { catalog, type getPlanOptions, type ServiceId } from '../../commerce/catalog.js'
import { Layout } from '../layout.js'

import { formatKobo } from '../money.js'
import { asset } from '../assets.js'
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

const intros: Record<ServiceId, string> = {
  waec: 'Select the subjects you are writing in WAEC (WASSCE). Choose up to nine.',
  neco: 'Select the subjects you are writing in NECO (SSCE). Choose up to nine.',
  jamb: 'Select the four subjects you are writing in UTME. Use of English is compulsory, so include English Language.',
  midnight: 'Select the subjects you want midnight papers for. Choose up to nine.',
}

const emptyHints: Record<ServiceId, string> = {
  waec: 'Select at least one to continue.',
  neco: 'Select at least one to continue.',
  jamb: 'Select four subjects, including English Language.',
  midnight: 'Select at least one to continue.',
}

function SelectionSummary({ labels, hint }: { labels: string[]; hint: string }) {
  if (!labels.length) return <>No subjects selected yet<small>{hint}</small></>
  return <>{labels.length} {labels.length === 1 ? 'subject' : 'subjects'} selected<small>{labels.join(', ')}</small></>
}

export function SubjectPage({ id, selected = [], options, message }: {
  id: ServiceId; selected?: string[]; options?: ReturnType<typeof getPlanOptions>; message?: string
}) {
  const service = catalog[id]
  const path = `/services/${id}/quote`
  return <Layout title={service.label} active="/services"><section class="wrap page">
    <a class="back-link" href="/services">← All services</a>
    <div class="page-heading"><h1>{service.label}</h1>
      <p>{intros[id]}</p>
    </div>
    <script src={asset('/assets/subject-picker.js')} defer></script>
    <form data-subject-limit={service.max} method="post" action={`/services/${id}/draft`} hx-post={path} hx-trigger="change" hx-target="#quote" hx-swap="outerHTML" hx-sync="this:replace">
      <fieldset><legend class="sr-only">Choose subjects</legend><div class="subject-grid">
        {service.subjects.map(subject => <label class="subject">
          <input type="checkbox" name="subjectId" value={subject.id} checked={selected.includes(subject.id)} />
          <span class="tick" aria-hidden="true">✓</span>
          <Icon paths={subjectIcons[subject.label] ?? ''} />
          <span class="subject-name">{subject.label}</span>
        </label>)}
      </div></fieldset>
      <Quote packageOnly={id === 'jamb'} options={options} message={options ? undefined : message ?? 'Select your subjects to see pricing.'} />
      <div class="pick">
        <p data-subject-summary="" data-empty-hint={emptyHints[id]} aria-live="polite">
          <SelectionSummary labels={service.subjects.filter(subject => selected.includes(subject.id)).map(subject => subject.label)} hint={emptyHints[id]} />
        </p>
        <button class="button" type="submit">Continue</button>
      </div>
    </form>
  </section></Layout>
}
