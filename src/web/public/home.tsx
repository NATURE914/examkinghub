import { ExamCards } from './services.js'

export function HomePage() {
  return <>
    <section class="hero">
      <div class="wrap hero-grid">
        <div>
          <h1>Your success <span>starts here.</span></h1>
          <p>Examination support for WAEC, NECO, and JAMB candidates.</p>
          <a class="button" href="/services">Explore services <span aria-hidden="true">→</span></a>
        </div>
        <div class="hero-art"><img src="/assets/exam-king.jpg" alt="Exam King" width="360" height="360" fetchpriority="high" /></div>
      </div>
    </section>
    <section class="wrap page home-services">
      <div class="page-heading"><h2>Examination Services</h2><p>Choose your exam and find support for the subjects you write.</p></div>
      <div class="service-grid"><ExamCards /></div>
    </section>
  </>
}
