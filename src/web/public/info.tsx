import type { Child } from 'hono/jsx'
import { contact } from '../layout.js'
import { CardsGrid, StatsSection, WhySection } from './sections.js'

function Reading({ title, intro, children }: { title: string; intro?: string; children?: Child }) {
  return <section class="wrap page reading">
    <h1>{title}</h1>
    {intro && <p class="intro">{intro}</p>}
    {children}
  </section>
}

function About() {
  return <>
    <Reading title="About Us" intro="Exam King Hub helps WAEC, NECO and JAMB candidates prepare smarter, stay informed and access reliable examination support, all in one place.">
      <p>We bring together subject support groups, free practice questions, registration guidance and official examination updates, so you spend less time searching and more time preparing.</p>
      <p><a class="button" href="/services">Explore our services</a></p>
    </Reading>
    <WhySection />
    <StatsSection />
  </>
}

function Cards() {
  return <section class="wrap page">
    <div class="page-heading"><h1>Scratch Cards and Tokens</h1><p>Result checker cards for your examinations, available soon.</p></div>
    <CardsGrid heading="h2" />
  </section>
}

function Contact() {
  return <Reading title="Contact" intro="Contact Exam King Hub for help choosing a service or accessing an order.">
    <ul class="contact-list">
      <li><span>Email</span><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
      <li><span>Phone</span><a href={contact.phoneHref}>{contact.phone}</a></li>
      <li><span>WhatsApp</span><a href={contact.whatsapp} target="_blank" rel="noopener">Chat with us on WhatsApp</a></li>
      <li><span>Location</span>{contact.location}</li>
    </ul>
  </Reading>
}

function RegistrationGuidance() {
  return <Reading title="Examination Registration Guidance" intro="Most registration problems come from small errors that are hard to fix later. Check every step.">
    <h2>Before you register</h2>
    <ul>
      <li>Use your name and date of birth exactly as on your birth certificate or school records.</li>
      <li>Use a phone number and email that you own and can open. Results and slips are sent there.</li>
      <li>Have a clear passport photograph ready, taken against a plain background.</li>
      <li>For JAMB, follow the current steps on jamb.gov.ng (NIN, profile code and e-PIN) before going to a CBT centre.</li>
    </ul>
    <h2>Mistakes to avoid</h2>
    <ul>
      <li><b>Spelling your name wrongly.</b> It is printed on your certificate and is costly to change.</li>
      <li><b>Choosing the wrong subjects.</b> Check that your subjects match your course requirements. For UTME, English plus three subjects relevant to your course.</li>
      <li><b>Paying an agent or an unofficial website.</b> Pay only through official portals and keep your receipt.</li>
      <li><b>Registering at the last minute.</b> Portals get crowded and deadlines are rarely extended.</li>
      <li><b>Not checking your slip.</b> Read every detail on your slip or profile and report errors immediately.</li>
      <li><b>Losing your login details.</b> Write down your registration number and PIN and keep them safe.</li>
      <li><b>Missing your centre details.</b> Confirm your centre, date and time a few days before the exam.</li>
    </ul>
    <h2>On exam day</h2>
    <ul>
      <li>Carry your slip, a valid ID and writing materials (pencils for objective papers).</li>
      <li>Arrive early, switch off your phone and listen carefully to instructions.</li>
    </ul>
    <p class="fine">Always confirm current requirements and fees on the official website of the exam body.</p>
  </Reading>
}

function ExamUpdates() {
  return <Reading title="Examination Updates and Information" intro="Last checked 29 November 2026.">
    <h2>Proposed 2027 timetable</h2>
    <p>The Federal Government announced a combined timetable in October 2026. JAMB has said these dates are provisional and not yet final.</p>
    <ul>
      <li><b>JAMB UTME:</b> 15 to 25 March 2027</li>
      <li><b>NECO SSCE:</b> 1 April to 14 May 2027</li>
      <li><b>WAEC WASSCE:</b> 11 May to 18 June 2027</li>
      <li><b>NABTEB:</b> 1 June to 5 July 2027</li>
      <li><b>Results:</b> WAEC, NECO and NABTEB results are targeted for August 2027, so admissions can begin in September.</li>
    </ul>
    <h2>Official websites</h2>
    <ul>
      <li><a href="https://www.jamb.gov.ng" target="_blank" rel="noopener">jamb.gov.ng</a> (UTME)</li>
      <li><a href="https://www.neco.gov.ng" target="_blank" rel="noopener">neco.gov.ng</a> (NECO)</li>
      <li><a href="https://www.waecnigeria.org" target="_blank" rel="noopener">waecnigeria.org</a> (WAEC)</li>
    </ul>
    <h2>Stay safe</h2>
    <ul>
      <li>Timetables can change. Confirm dates on the official site before you plan.</li>
      <li>Never share your PIN or password.</li>
    </ul>
  </Reading>
}

export const information: Record<string, { title: string; Page: () => Child }> = {
  '/about': { title: 'About Us', Page: About },
  '/cards': { title: 'Scratch Cards and Tokens', Page: Cards },
  '/contact': { title: 'Contact', Page: Contact },
  '/registration-guidance': { title: 'Examination Registration Guidance', Page: RegistrationGuidance },
  '/exam-updates': { title: 'Examination Updates', Page: ExamUpdates },
}
