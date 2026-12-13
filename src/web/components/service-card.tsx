export const serviceIcons = {
  waec: 'M5 4h12a2 2 0 0 1 2 2v13H7a2 2 0 0 1-2-2zM8 8h8M8 12h5',
  neco: 'm3 9 9-5 9 5-9 5-9-5zm4 3v5c2 3 8 3 10 0v-5',
  jamb: 'M3 5h18v12H3zM12 17v4M8 21h8',
  midnight: 'M20 15.5A8 8 0 0 1 8.5 4 8 8 0 1 0 20 15.5Z',
  registration: 'M20 12v7H4V4h10m-6 7 3 3 9-9',
  resources: 'M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1v14',
  updates: 'M5 17h14l-2-3V9a5 5 0 0 0-10 0v5zm5 3h4',
}

export function ServiceCard({ icon, title, href, description }: {
  icon: keyof typeof serviceIcons; title: string; href: string; description?: string
}) {
  return <a class="service-card" href={href}>
    <span class="service-icon"><svg viewBox="0 0 24 24" aria-hidden="true"><path d={serviceIcons[icon]} /></svg></span>
    <h2>{title}</h2>
    {description && <p>{description}</p>}
    <span class="card-action">{description ? 'Open' : 'Choose subjects'} <span aria-hidden="true">→</span></span>
  </a>
}
