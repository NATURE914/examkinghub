import { catalog, serviceIds } from '../../commerce/catalog.js'
import { ServiceCard } from '../components/service-card.js'

export function ExamCards({ heading }: { heading?: 'h2' | 'h3' }) {
  return <>{serviceIds.map(id => <ServiceCard heading={heading} icon={id} title={catalog[id].label} href={`/services/${id}`} />)}</>
}

export function InfoCards({ heading }: { heading?: 'h2' | 'h3' }) {
  return <>
    <ServiceCard heading={heading} icon="reg" title="Examination Registration Guidance" href="/registration-guidance" description="Step-by-step explanations of how registration works, so you avoid common mistakes." />
    <ServiceCard heading={heading} icon="book" title="Past Questions and Practice" href="/practice" description="Free practice questions by subject with instant marking, plus tips for using past papers well." />
    <ServiceCard heading={heading} icon="bell" title="Examination Updates and Information" href="/exam-updates" description="Stay informed about timetables, announcements and official examination notices." />
  </>
}

export function ServicesPage() {
  return <section class="wrap page">
    <div class="page-heading">
      <h1>Examination Services</h1>
      <p>Everything you need to prepare and stay informed in one place.</p>
    </div>
    <div class="service-grid" id="exams">
      <ExamCards heading="h2" />
      <InfoCards heading="h2" />
    </div>
  </section>
}
