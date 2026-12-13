export const information = {
  '/about': { title: 'About Us', body: 'Exam King Hub helps WAEC, NECO, and JAMB candidates find examination support, study guidance, and official information.' },
  '/cards': { title: 'Scratch Cards and Tokens', body: 'WAEC result checker scratch cards and NECO tokens are coming soon.' },
  '/contact': { title: 'Contact', body: 'Contact Exam King Hub for help choosing a service or accessing an order.',
    links: [['mailto:kingexam451@gmail.com', 'kingexam451@gmail.com'], ['tel:+2348035840821', '+234 803 584 0821']] },
  '/registration-guidance': { title: 'Examination Registration Guidance', body: 'Check your personal details and subject choices before you submit your registration. Use the official examination body’s instructions.' },
  '/study-resources': { title: 'Past Questions and Study Resources', body: 'Ask your school or check the examination body’s website for official past papers. Practise under timed conditions and review the questions you missed.' },
  '/exam-updates': { title: 'Examination Updates', body: 'Confirm exam schedules and registration dates directly with the examination body.',
    links: [['https://www.waecnigeria.org/', 'WAEC'], ['https://www.neco.gov.ng/', 'NECO'], ['https://www.jamb.gov.ng/', 'JAMB']] },
} satisfies Record<string, { title: string; body: string; links?: string[][] }>

export function InfoPage({ title, body, links }: { title: string; body: string; links?: string[][] }) {
  return <section class="wrap page reading">
    <h1>{title}</h1>
    <p>{body}</p>
    {links && <ul>{links.map(([href, label]) => <li><a href={href}>{label}</a></li>)}</ul>}
  </section>
}
