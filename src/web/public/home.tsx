import { raw } from 'hono/html'
import { totalQuestions } from '../../practice/practice.js'
import { asset } from '../assets.js'
import { CardsGrid, FinalCta, ReviewsSection, StatsSection, WhySection } from './sections.js'
import { ExamCards, InfoCards } from './services.js'

// The client's animated hero logo: spinning ring and floating badges around the Exam King mark.
const heroArt = () => raw(`<svg viewBox="0 0 480 420" aria-hidden="true" focusable="false">
<defs><clipPath id="lgClip"><circle cx="240" cy="210" r="172"/></clipPath></defs>
<circle cx="240" cy="210" r="178" fill="#0B0B0F" stroke="#60A5FA" stroke-width="3"/>
<image href="${asset('/assets/exam-king.jpg')}" x="68" y="38" width="344" height="344" preserveAspectRatio="xMidYMid slice" clip-path="url(#lgClip)"/>
<circle class="avring" cx="240" cy="210" r="190" fill="none" stroke="#60A5FA" stroke-width="4" stroke-dasharray="22 14" stroke-linecap="round"/>
<g class="fl"><rect x="48" y="80" width="64" height="64" rx="16" fill="#fff"/><path d="M62 120l8-26 10 26m-15-8h14" stroke="#2563EB" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="92" y="106" font-family="Poppins" font-weight="800" font-size="20" fill="#2563EB">A+</text></g>
<g class="fl fl2"><rect x="372" y="60" width="64" height="64" rx="16" fill="#fff"/><path d="M386 100l18-24 18 24m-30 0h24v14h-24z" stroke="#2563EB" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g class="fl fl3"><rect x="384" y="200" width="60" height="60" rx="16" fill="#fff"/><path d="M398 232l10 10 22-24" stroke="#10B981" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>
<g class="fl fl2"><circle cx="64" cy="210" r="30" fill="#fff"/><path d="M64 192v18l12 8" stroke="#2563EB" stroke-width="4" fill="none" stroke-linecap="round"/></g>
</svg>`)

const exams = [
  ['waec', 'WAEC (WASSCE)'], ['neco', 'NECO (SSCE)'], ['jamb', 'JAMB (UTME)'], ['midnight', 'Midnight Papers'],
] as const

function ExamChooser() {
  return <div id="exam-chooser" class="chooser" popover="auto" role="dialog" aria-labelledby="exam-chooser-title">
    <button class="chooser-close" type="button" popovertarget="exam-chooser" popovertargetaction="hide" aria-label="Close">✕</button>
    <h2 id="exam-chooser-title">Get started</h2>
    <p>Which exam are you preparing for? Pick one, then choose your subjects.</p>
    <div class="chooser-list">
      {exams.map(([id, label]) => <a class="button" href={`/services/${id}`}>{label}</a>)}
    </div>
    <a class="more" href="/practice">Or try free practice questions →</a>
  </div>
}

export function HomePage() {
  return <>
    <section class="hero">
      <div class="wrap hero-grid">
        <div>
          <h1>YOUR SUCCESS STARTS HERE.</h1>
          <p class="sub">We Make Examination Support Smarter, Easier and More Accessible.</p>
          <p class="lede">Prepare smarter, stay informed and access reliable examination support with EXAM KING. Your academic journey deserves the best support.</p>
          <div class="cta">
            <a class="button" href="#services">Get Started</a>
            <button class="button button-ghost" type="button" popovertarget="exam-chooser">Explore Services</button>
          </div>
          <ExamChooser />
        </div>
        <div class="hero-art">{heroArt()}</div>
      </div>
    </section>
    <section class="band" id="services"><div class="wrap">
      <div class="head"><h2>Examination Services</h2><p>Everything you need to prepare and stay informed in one place.</p></div>
      <div class="service-grid"><ExamCards /><InfoCards /></div>
    </div></section>
    <section class="band practice-band"><div class="wrap practice-promo">
      <div>
        <p class="eyebrow">Free for everyone</p>
        <h2>Practise before the real thing</h2>
        <p>{totalQuestions.toLocaleString('en-NG')} WAEC, NECO and JAMB style questions across English, Mathematics, Biology, Chemistry, Physics and Economics. Instant marking, a running score, and a list of the questions you missed.</p>
      </div>
      <a class="button" href="/practice">Start practising <span aria-hidden="true">→</span></a>
    </div></section>
    <section class="band" id="cards"><div class="wrap">
      <div class="head"><h2>Scratch Cards and Tokens</h2><p>Result checker cards for your examinations, available soon.</p></div>
      <CardsGrid />
    </div></section>
    <WhySection />
    <StatsSection />
    <ReviewsSection />
    <FinalCta />
  </>
}
