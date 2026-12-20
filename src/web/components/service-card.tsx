import { Icon, uiIcons } from './icons.js'

export function ServiceCard({ icon, title, href, description, heading = 'h3' }: {
  icon: keyof typeof uiIcons; title: string; href: string; description?: string; heading?: 'h2' | 'h3'
}) {
  const Heading = heading
  return <a class="card service-card" href={href}>
    <Icon paths={uiIcons[icon]} />
    <Heading>{title}</Heading>
    {description && <p>{description}</p>}
    <span class="more">{description ? 'Open' : 'Choose subjects'} <span aria-hidden="true">→</span></span>
  </a>
}
