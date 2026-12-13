import { catalog, serviceIds } from '../../commerce/catalog.js'
import { ServiceCard } from '../components/service-card.js'

export function ExamCards() {
  return <>{serviceIds.map(id => <ServiceCard icon={id} title={catalog[id].label} href={`/services/${id}`} />)}</>
}

export function ServicesPage() {
  return <section class="wrap page">
    <div class="page-heading">
      <h1>Examination Services</h1>
      <p>Everything you need to prepare and stay informed in one place.</p>
    </div>
    <div class="service-grid" id="exams">
      <ExamCards />
      <ServiceCard icon="registration" title="Examination Registration Guidance" href="/registration-guidance" description="What to prepare before you register and how to avoid common mistakes." />
      <ServiceCard icon="resources" title="Past Questions and Study Resources" href="/study-resources" description="Find official past papers and plan your subject practice." />
      <ServiceCard icon="updates" title="Examination Updates" href="/exam-updates" description="Find official information for WAEC, NECO, and JAMB." />
    </div>
  </section>
}
