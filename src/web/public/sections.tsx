import { Icon, uiIcons } from '../components/icons.js'

const why: [keyof typeof uiIcons, string][] = [
  ['shield', 'Reliable Examination Information'], ['heart', 'Student-Friendly Support'],
  ['key', 'Easy Access to Resources'], ['bolt', 'Fast Updates'], ['bulb', 'Smart Learning Experience'],
]

export function WhySection({ title = 'h2' }: { title?: 'h1' | 'h2' }) {
  const Title = title
  return <section class="band why"><div class="wrap">
    <div class="head"><Title>Why Choose EXAM KING?</Title><p>Built around what candidates actually need.</p></div>
    <div class="grid5">{why.map(([icon, label]) => <div class="item"><Icon paths={uiIcons[icon]} /><h3>{label}</h3></div>)}</div>
  </div></section>
}

const stats = [
  { target: 10000, suffix: '+', label: 'Students Reached' },
  { target: 500, suffix: '+', label: 'Examination Resources' },
  { target: 6, suffix: '', label: 'Available Services' },
  { target: 95, suffix: '%', label: 'Student Satisfaction' },
]

export function StatsSection() {
  return <section class="band stats"><div class="wrap">
    <div class="head"><h2>EXAM KING in Numbers</h2><p>Platform highlights at a glance.</p></div>
    <div class="sgrid">{stats.map(stat => <div class="stat">
      <b data-target={String(stat.target)} data-suffix={stat.suffix}>{stat.target.toLocaleString('en-NG')}{stat.suffix}</b>
      <span>{stat.label}</span>
    </div>)}</div>
  </div></section>
}

const reviews = [
  { quote: 'The registration guidance saved me hours of confusion. Everything was explained clearly.', name: 'Nnamdi.', detail: 'WAEC candidate' },
  { quote: 'I like having updates and study resources in one place instead of searching everywhere.', name: 'Ezinne.', detail: 'JAMB candidate' },
  { quote: 'Simple to use on my phone, and the information is easy to follow.', name: 'Kiara.', detail: 'NECO candidate' },
  { quote: 'I used only EXAM KING. No combination, no other material. I just followed their past questions and materials, and my WAEC result came out with 5 A1s.', name: 'Nnamdi.', detail: 'WAEC candidate. Result: Marketing A1, Geography A1, Civic Education A1, Agriculture A1, Biology A1, Mathematics B2, English B3, Chemistry B3, Physics B3.', wide: true },
]

export function ReviewsSection() {
  return <section class="band"><div class="wrap">
    <div class="head"><h2>What Students Say</h2><p>Real feedback from candidates who prepared with EXAM KING.</p></div>
    <div class="grid3">{reviews.map(review => <figure class={`card tcard${review.wide ? ' wide' : ''}`}>
      <span class="demo">REVIEWS</span>
      <blockquote>{review.quote}</blockquote>
      <figcaption class="who"><span class="av" aria-hidden="true">{review.name[0]}</span><span><b>{review.name}</b><small>{review.detail}</small></span></figcaption>
    </figure>)}</div>
  </div></section>
}

export function CardsGrid({ heading = 'h3' }: { heading?: 'h2' | 'h3' }) {
  const Heading = heading
  return <div class="grid3 duo">
    <article class="card"><span class="demo">Coming soon</span><Icon paths={'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>'} />
      <Heading>WAEC Scratch Card</Heading><p>Result checker card for WAEC candidates. Use the PIN and serial number to check your results online.</p>
      <span class="button button-disabled" aria-disabled="true">Coming soon</span></article>
    <article class="card"><span class="demo">Coming soon</span><Icon paths={uiIcons.key} />
      <Heading>NECO Token</Heading><p>Result checking token for NECO candidates, used on the official NECO results portal.</p>
      <span class="button button-disabled" aria-disabled="true">Coming soon</span></article>
  </div>
}

export function FinalCta() {
  return <section class="final"><div class="wrap"><div class="box">
    <h2>READY TO TAKE YOUR NEXT STEP?</h2>
    <p>Join EXAM KING today and make your examination journey easier.</p>
    <div class="cta"><a class="button button-white" href="/services">Explore Services</a><a class="button button-ghost" href="/practice">Try free practice</a></div>
  </div></div></section>
}
