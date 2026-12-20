import { rawBank } from './bank.js'

export type Question = { text: string; options: string[]; answer: number }
export type PracticeSubject = { slug: string; label: string; blurb: string; questions: Question[] }

const blurbs: Record<string, string> = {
  English: 'Synonyms, opposites, tenses, plurals and usage.',
  Mathematics: 'Algebra, percentages, mensuration and statistics.',
  Biology: 'Cells, organs, plants, genetics and ecology.',
  Chemistry: 'Symbols, formulae, atomic numbers and reactions.',
  Physics: 'SI units, definitions, motion and electricity.',
  Economics: 'Demand, supply, money, trade and key terms.',
}

export const PAGE_SIZE = 10

export const practiceSubjects: PracticeSubject[] = Object.entries(rawBank).map(([label, questions]) => ({
  slug: label.toLowerCase(),
  label: label === 'English' ? 'English Language' : label,
  blurb: blurbs[label] ?? '',
  questions: questions.map(([text, options, answer]) => ({ text, options: options.map(String), answer })),
}))

export const totalQuestions = practiceSubjects.reduce((sum, subject) => sum + subject.questions.length, 0)

export function findSubject(slug: string | undefined) {
  return practiceSubjects.find(subject => subject.slug === slug)
}

export function pageCount(subject: PracticeSubject) {
  return Math.ceil(subject.questions.length / PAGE_SIZE)
}

export function clampPage(subject: PracticeSubject, value: string | undefined) {
  const page = Number.parseInt(value ?? '1', 10)
  return Number.isFinite(page) ? Math.min(Math.max(page, 1), pageCount(subject)) : 1
}

/**
 * Progress is one character per question: "-" for unanswered, or the chosen
 * option index. It lives in a cookie so practice works without an account.
 */
export type Progress = (number | null)[]

export const progressCookie = (subject: PracticeSubject) => `practice_${subject.slug}`

export function decodeProgress(subject: PracticeSubject, raw: string | undefined): Progress {
  const total = subject.questions.length
  return Array.from({ length: total }, (_, index) => {
    const choice = Number.parseInt(raw?.[index] ?? '-', 10)
    return Number.isInteger(choice) && choice >= 0 && choice < subject.questions[index]!.options.length ? choice : null
  })
}

export function encodeProgress(progress: Progress) {
  return progress.map(choice => choice ?? '-').join('').replace(/-+$/, '')
}

export function recordAnswer(subject: PracticeSubject, progress: Progress, question: number, choice: number) {
  const target = subject.questions[question]
  if (!target || !Number.isInteger(choice) || choice < 0 || choice >= target.options.length) return progress
  if (progress[question] != null) return progress
  const next = progress.slice()
  next[question] = choice
  return next
}

export function score(subject: PracticeSubject, progress: Progress) {
  let answered = 0
  let correct = 0
  progress.forEach((choice, index) => {
    if (choice == null) return
    answered++
    if (subject.questions[index]!.answer === choice) correct++
  })
  return { answered, correct, total: subject.questions.length }
}
