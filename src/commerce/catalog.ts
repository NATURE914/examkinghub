export const serviceIds = ['waec', 'neco', 'jamb', 'midnight'] as const
export type ServiceId = typeof serviceIds[number]
export type Plan = 'selected' | 'bundle'
export const jambPackageKobo = 4_500_000

const subjects = [
  'Mathematics', 'English Language', 'Biology', 'Chemistry', 'Physics',
  'Government', 'Economics', 'Literature', 'Further Mathematics',
  'Agricultural Science', 'Civic Education', 'Commerce', 'Financial Accounting',
  'Geography', 'History', 'Christian Religious Studies', 'Islamic Studies',
  'Computer Studies', 'Data Processing', 'Nigerian Languages', 'Technical Drawing',
  'Food and Nutrition', 'Visual Art', 'Marketing',
].map(label => ({ id: label.toLowerCase().replaceAll(' ', '-'), label }))

const jambSubjects = subjects.filter(({ id }) => ![
  'further-mathematics', 'data-processing', 'nigerian-languages', 'technical-drawing',
  'food-and-nutrition', 'visual-art', 'marketing',
].includes(id))

export const catalog = {
  waec: { plans: ['selected', 'bundle'], label: 'WAEC Support', subjects, min: 1, max: 9, required: [], bundle: true },
  neco: { plans: ['selected', 'bundle'], label: 'NECO Support', subjects, min: 1, max: 9, required: [], bundle: true },
  jamb: { plans: ['bundle'], label: 'JAMB Support', subjects: jambSubjects, min: 4, max: 4, required: ['english-language'], bundle: true },
  midnight: { plans: ['selected'], label: 'Midnight Papers', subjects, min: 1, max: 9, required: [], bundle: false },
}

export function getSelectedSubjects(serviceId: ServiceId, subjectIds: string[]) {
  const service = catalog[serviceId]
  const selected = service.subjects.filter(subject => subjectIds.includes(subject.id))
  if (selected.length !== subjectIds.length || selected.length < service.min ||
      selected.length > service.max || service.required.some(id => !subjectIds.includes(id))) {
    return null
  }

  return selected
}

export function getPlanOptions(
  serviceId: ServiceId,
  subjectIds: string[],
  pricing: { perSubjectKobo: number | null; bundleKobo: number | null },
) {
  const selected = getSelectedSubjects(serviceId, subjectIds)
  if (!selected) return null

  const options: Partial<Record<Plan, number>> = {}
  if (catalog[serviceId].plans.includes('selected') && pricing.perSubjectKobo !== null) {
    options.selected = pricing.perSubjectKobo * selected.length
  }
  if (catalog[serviceId].bundle && pricing.bundleKobo !== null) options.bundle = pricing.bundleKobo
  if (!Object.keys(options).length) return null
  return { options, subjectLabels: selected.map(subject => subject.label) }
}
