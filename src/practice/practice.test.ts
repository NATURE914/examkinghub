import { expect, test } from 'bun:test'
import { practiceRoutes } from '../web/practice/routes.js'
import { decodeProgress, encodeProgress, findSubject, practiceSubjects, recordAnswer, score, totalQuestions } from './practice.js'

const maths = findSubject('mathematics')!

test('question bank is stable and well formed', () => {
  expect(practiceSubjects.map(subject => subject.slug)).toEqual(['english', 'mathematics', 'biology', 'chemistry', 'physics', 'economics'])
  expect(totalQuestions).toBeGreaterThan(1000)
  for (const subject of practiceSubjects) {
    for (const question of subject.questions) {
      expect(question.options.length).toBeGreaterThanOrEqual(2)
      expect(question.answer).toBeGreaterThanOrEqual(0)
      expect(question.answer).toBeLessThan(question.options.length)
      expect(new Set(question.options).size).toBe(question.options.length)
    }
  }
  // Seeded generator: the same question must sit at the same index on every server.
  expect(maths.questions[0]!.text).toBe('Simplify 3/4 + 2/3.')
})

test('progress round-trips and keeps the first answer', () => {
  let progress = decodeProgress(maths, undefined)
  expect(score(maths, progress)).toEqual({ answered: 0, correct: 0, total: maths.questions.length })
  progress = recordAnswer(maths, progress, 0, maths.questions[0]!.answer)
  progress = recordAnswer(maths, progress, 2, (maths.questions[2]!.answer + 1) % 4)
  progress = recordAnswer(maths, progress, 0, (maths.questions[0]!.answer + 1) % 4)
  expect(score(maths, progress)).toEqual({ answered: 2, correct: 1, total: maths.questions.length })
  const encoded = encodeProgress(progress)
  expect(encoded).toMatch(/^\d-\d$/)
  expect(decodeProgress(maths, encoded)).toEqual(progress)
  expect(decodeProgress(maths, 'x9?')).toEqual(decodeProgress(maths, undefined))
})

test('answering over htmx marks the question and updates the score cookie', async () => {
  const response = await practiceRoutes.request('/practice/mathematics/answer', {
    method: 'POST',
    headers: { 'HX-Request': 'true', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `q=0&o=${maths.questions[0]!.answer}&page=1`,
  })
  expect(response.status).toBe(200)
  const body = await response.text()
  expect(body).toContain('is-right')
  expect(body).toContain('hx-swap-oob="true"')
  expect(response.headers.get('Set-Cookie')).toContain('practice_mathematics=')

  const page = await practiceRoutes.request('/practice/mathematics', {
    headers: { Cookie: response.headers.get('Set-Cookie')!.split(';')[0]! },
  })
  expect(await page.text()).toContain('class="qq is-right"')
})

test('answering without htmx redirects back to the question', async () => {
  const response = await practiceRoutes.request('/practice/physics/answer', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'q=14&o=0',
  })
  expect(response.status).toBe(303)
  expect(response.headers.get('Location')).toBe('/practice/physics?page=2#q-15')
})

test('unknown subjects and questions are rejected', async () => {
  expect((await practiceRoutes.request('/practice/astrology')).status).toBe(404)
  const response = await practiceRoutes.request('/practice/physics/answer', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'q=99999&o=0',
  })
  expect(response.status).toBe(400)
})

test('checkout plan descriptions match the client wording and compute the bundle break-even', async () => {
  const { planDescription } = await import('../web/checkout/review.js')
  const neco = { serviceId: 'neco' as const, options: { selected: 450_000, bundle: 650_000 } }
  expect(planDescription(neco, 'selected', 3)).toBe('₦1,500.00 per subject. Pay to join the VIP group.')
  expect(planDescription(neco, 'bundle', 3)).toBe('Up to 9 subjects at one flat price. Cheaper from 5 subjects up.')
  expect(planDescription({ serviceId: 'jamb', options: { bundle: 4_500_000 } }, 'bundle', 4))
    .toBe('One price for the 4 subjects required for UTME. Pay to join the VIP group.')
})
