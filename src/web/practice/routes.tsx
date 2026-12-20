import { Hono } from 'hono'
import type { Context } from 'hono'
import { getCookie, setCookie, deleteCookie } from 'hono/cookie'
import {
  PAGE_SIZE, clampPage, decodeProgress, encodeProgress, findSubject, pageCount, practiceSubjects,
  progressCookie, recordAnswer, score, totalQuestions, type PracticeSubject, type Progress,
} from '../../practice/practice.js'
import { Icon, subjectIcons } from '../components/icons.js'
import { Layout } from '../layout.js'

const letters = 'ABCD'
const cookiePath = '/practice'

function readProgress(c: Context, subject: PracticeSubject) {
  return decodeProgress(subject, getCookie(c, progressCookie(subject)))
}

function saveProgress(c: Context, subject: PracticeSubject, progress: Progress) {
  setCookie(c, progressCookie(subject), encodeProgress(progress), {
    path: cookiePath, maxAge: 60 * 60 * 24 * 180, sameSite: 'Lax', httpOnly: true,
    secure: new URL(c.req.url).protocol === 'https:',
  })
}

const subjectPath = (subject: PracticeSubject, page?: number) =>
  `/practice/${subject.slug}${page && page > 1 ? `?page=${page}` : ''}`

const studyTips = [
  'Time yourself, as in the real exam.',
  'Mark your work, then study every question you got wrong.',
  'Practise the same topic across several years to spot repeated patterns.',
  'Read the official syllabus for your subject so you know what is examined.',
  'Get official past papers from your school, the exam body’s website or a reliable bookshop.',
]

export function StudyTips() {
  return <div class="tips">
    <h2>How to use past questions well</h2>
    <ul>{studyTips.map(tip => <li>{tip}</li>)}</ul>
  </div>
}

function Score({ subject, progress, oob = false }: { subject: PracticeSubject; progress: Progress; oob?: boolean }) {
  const { answered, correct, total } = score(subject, progress)
  const percent = answered ? Math.round(correct / answered * 100) : 0
  return <div id="practice-score" class="practice-score" hx-swap-oob={oob ? 'true' : undefined} aria-live="polite">
    <div><b>{correct}</b><span>correct</span></div>
    <div><b>{answered}</b><span>of {total} answered</span></div>
    <div><b>{answered ? `${percent}%` : '–'}</b><span>accuracy</span></div>
    <div class="meter" role="progressbar" aria-label="Questions answered" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered}>
      <i style={`width:${answered / total * 100}%`} />
    </div>
  </div>
}

function QuestionCard({ subject, index, choice, page }: { subject: PracticeSubject; index: number; choice: number | null; page: number }) {
  const question = subject.questions[index]!
  const answered = choice != null
  const action = `/practice/${subject.slug}/answer`
  return <form id={`q-${index + 1}`} class={`qq${answered ? (choice === question.answer ? ' is-right' : ' is-wrong') : ''}`}
    method="post" action={action} hx-post={action} hx-target="this" hx-swap="outerHTML">
    <input type="hidden" name="q" value={String(index)} />
    <input type="hidden" name="page" value={String(page)} />
    <p class="qtext"><span>{index + 1}.</span> {question.text}</p>
    <div class="qopts">
      {question.options.map((option, optionIndex) => {
        const state = !answered ? '' : optionIndex === question.answer ? ' good' : optionIndex === choice ? ' bad' : ''
        return <button type="submit" name="o" value={String(optionIndex)} class={`qo${state}`} disabled={answered}>
          <span class="qletter">{letters[optionIndex]}</span>{option}
        </button>
      })}
    </div>
    {answered && <p class="qfeedback" role="status">
      {choice === question.answer ? 'Correct.' : `Not quite. The answer is ${letters[question.answer]}: ${question.options[question.answer]}.`}
    </p>}
  </form>
}

function Pager({ subject, page }: { subject: PracticeSubject; page: number }) {
  const pages = pageCount(subject)
  return <nav class="pager" aria-label="Question pages">
    {page > 1 ? <a class="qc" href={subjectPath(subject, page - 1)}>← Previous</a> : <span class="qc" aria-disabled="true">← Previous</span>}
    <span class="pager-info">Page {page} of {pages}</span>
    {page < pages ? <a class="qc" href={subjectPath(subject, page + 1)}>Next →</a> : <span class="qc" aria-disabled="true">Next →</span>}
  </nav>
}

function SubjectChips({ current }: { current?: string }) {
  return <nav class="qchips" aria-label="Practice subjects">
    {practiceSubjects.map(subject =>
      <a class="qc" href={`/practice/${subject.slug}`} aria-current={subject.slug === current ? 'page' : undefined}>{subject.label}</a>)}
  </nav>
}

function PracticeHome({ progress }: { progress: Record<string, Progress> }) {
  return <>
    <section class="page-hero"><div class="wrap">
      <p class="eyebrow">Free practice · no account needed</p>
      <h1>Practice Questions</h1>
      <p>{totalQuestions.toLocaleString('en-NG')} questions in the style of WAEC, NECO and JAMB papers, covering topics that come up often. Answer, get instant feedback, and keep your score as you go.</p>
    </div></section>
    <section class="wrap page">
      <div class="practice-grid">
        {practiceSubjects.map(subject => {
          const { answered, correct, total } = score(subject, progress[subject.slug]!)
          return <a class="card practice-card" href={`/practice/${subject.slug}`}>
            <Icon paths={subjectIcons[subject.label] ?? ''} />
            <h2>{subject.label}</h2>
            <p>{subject.blurb}</p>
            <div class="meter" aria-hidden="true"><i style={`width:${answered / total * 100}%`} /></div>
            <small>{answered ? `${answered} of ${total} answered · ${correct} correct` : `${total} questions`}</small>
            <span class="more">{answered ? 'Continue' : 'Start practising'} →</span>
          </a>
        })}
      </div>
      <p class="fine">These are original practice questions, not copies of official papers. Your progress is saved in this browser.</p>
      <StudyTips />
    </section>
  </>
}

function PracticeSubjectPage({ subject, page, progress }: { subject: PracticeSubject; page: number; progress: Progress }) {
  const start = (page - 1) * PAGE_SIZE
  const end = Math.min(start + PAGE_SIZE, subject.questions.length)
  const { answered } = score(subject, progress)
  return <section class="wrap page practice-page">
    <a class="back-link" href="/practice">← All subjects</a>
    <div class="practice-head">
      <Icon paths={subjectIcons[subject.label] ?? ''} />
      <div><h1>{subject.label}</h1><p>Questions {start + 1} to {end} of {subject.questions.length}</p></div>
    </div>
    <SubjectChips current={subject.slug} />
    <Score subject={subject} progress={progress} />
    <Pager subject={subject} page={page} />
    <div class="questions">
      {subject.questions.slice(start, end).map((_, offset) =>
        <QuestionCard subject={subject} index={start + offset} choice={progress[start + offset] ?? null} page={page} />)}
    </div>
    <Pager subject={subject} page={page} />
    <div class="practice-actions">
      <a class="button button-secondary" href={`/practice/${subject.slug}/review`}>Review my mistakes</a>
      {answered > 0 && <form method="post" action={`/practice/${subject.slug}/reset`}>
        <button class="button button-secondary" type="submit">Start {subject.label} again</button>
      </form>}
    </div>
  </section>
}

function ReviewPage({ subject, progress }: { subject: PracticeSubject; progress: Progress }) {
  const mistakes = progress.flatMap((choice, index) =>
    choice != null && choice !== subject.questions[index]!.answer ? [{ index, choice }] : [])
  const { answered, correct } = score(subject, progress)
  return <section class="wrap page practice-page">
    <a class="back-link" href={`/practice/${subject.slug}`}>← Back to {subject.label}</a>
    <div class="practice-head">
      <Icon paths={subjectIcons[subject.label] ?? ''} />
      <div><h1>{subject.label}: your mistakes</h1>
        <p>{answered ? `${correct} of ${answered} correct so far.` : 'You have not answered any questions yet.'}</p></div>
    </div>
    {mistakes.length === 0
      ? <p class="empty">{answered ? 'No mistakes so far. Keep going!' : 'Answer some questions and any you get wrong will show up here.'}</p>
      : <ol class="review-list">{mistakes.map(({ index, choice }) => {
        const question = subject.questions[index]!
        return <li>
          <p class="qtext"><span>{index + 1}.</span> {question.text}</p>
          <p class="review-bad">Your answer: {letters[choice]}. {question.options[choice]}</p>
          <p class="review-good">Correct answer: {letters[question.answer]}. {question.options[question.answer]}</p>
          <a class="more" href={`${subjectPath(subject, Math.floor(index / PAGE_SIZE) + 1)}#q-${index + 1}`}>See it in context →</a>
        </li>
      })}</ol>}
  </section>
}

function noStore(c: Context) {
  c.header('Cache-Control', 'private, no-store')
}

export const practiceRoutes = new Hono()
  .get('/practice', c => {
    noStore(c)
    const progress = Object.fromEntries(practiceSubjects.map(subject => [subject.slug, readProgress(c, subject)]))
    return c.html(<Layout title="Practice Questions" active="/practice"><PracticeHome progress={progress} /></Layout>)
  })
  .get('/practice/:subject', c => {
    const subject = findSubject(c.req.param('subject'))
    if (!subject) return c.notFound()
    noStore(c)
    const page = clampPage(subject, c.req.query('page'))
    return c.html(<Layout title={`${subject.label} Practice`} active="/practice">
      <PracticeSubjectPage subject={subject} page={page} progress={readProgress(c, subject)} />
    </Layout>)
  })
  .get('/practice/:subject/review', c => {
    const subject = findSubject(c.req.param('subject'))
    if (!subject) return c.notFound()
    noStore(c)
    return c.html(<Layout title={`${subject.label} Review`} active="/practice">
      <ReviewPage subject={subject} progress={readProgress(c, subject)} />
    </Layout>)
  })
  .post('/practice/:subject/answer', async c => {
    const subject = findSubject(c.req.param('subject'))
    if (!subject) return c.notFound()
    const body = await c.req.parseBody()
    const question = Number(body.q)
    const choice = Number(body.o)
    if (!Number.isInteger(question) || !subject.questions[question]) return c.text('Unknown question', 400)
    const progress = recordAnswer(subject, readProgress(c, subject), question, choice)
    saveProgress(c, subject, progress)
    noStore(c)
    c.header('Vary', 'HX-Request')
    const page = Math.floor(question / PAGE_SIZE) + 1
    if (c.req.header('HX-Request') === 'true') {
      return c.html(<>
        <QuestionCard subject={subject} index={question} choice={progress[question] ?? null} page={page} />
        <Score subject={subject} progress={progress} oob />
      </>)
    }
    return c.redirect(`${subjectPath(subject, page)}#q-${question + 1}`, 303)
  })
  .post('/practice/:subject/reset', c => {
    const subject = findSubject(c.req.param('subject'))
    if (!subject) return c.notFound()
    deleteCookie(c, progressCookie(subject), { path: cookiePath })
    return c.redirect(`/practice/${subject.slug}`, 303)
  })
