import type { Child } from 'hono/jsx'
import { html } from 'hono/html'
import { Brand } from './components/brand.js'
import { asset } from './assets.js'

const links = [
  ['/', 'Home'], ['/about', 'About Us'], ['/services', 'Our Services'], ['/practice', 'Practice'],
  ['/cards', 'Cards'], ['/contact', 'Contact'], ['/orders', 'My Orders'],
] as const

export const contact = {
  email: 'kingexam451@gmail.com',
  phone: '+234 803 584 0821',
  phoneHref: 'tel:+2348035840821',
  whatsapp: 'https://wa.me/2348035840821',
  location: 'Enugu State, Nigeria',
}

export function Layout({ title, active, children }: { title: string; active?: string; children: Child }) {
  return html`<!doctype html>${<html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
      <meta name="theme-color" content="#0A1F44" />
      <title>{title} | Exam King Hub</title>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="" />
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700;800&family=Inter:wght@400;500;600&display=swap" />
      <link rel="stylesheet" href={asset('/assets/site.css')} />
      <script src={asset('/assets/htmx.min.js')} defer></script>
      <script src={asset('/assets/site.js')} defer></script>
    </head>
    <body>
      <a class="skip-link" href="#main">Skip to content</a>
      <header class="site-header">
        <div class="wrap header-row">
          <Brand />
          <nav class="desktop-nav" aria-label="Main navigation">
            {links.map(([href, label]) => <a href={href} aria-current={active === href ? 'page' : undefined}>{label}</a>)}
          </nav>
          <details class="mobile-nav">
            <summary aria-label="Menu">☰</summary>
            <nav aria-label="Main navigation">
              {links.map(([href, label]) => <a href={href} aria-current={active === href ? 'page' : undefined}>{label}</a>)}
            </nav>
          </details>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer class="site-footer"><div class="wrap">
        <div class="fgrid">
          <div>
            <Brand />
            <p>Smarter, easier and more accessible examination support for WAEC, NECO and JAMB candidates.</p>
            <div class="soc">
              <a href={contact.whatsapp} aria-label="WhatsApp" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2zm0 2a8 8 0 110 16 8 8 0 01-4.1-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8 8 0 0112 4zm-3 3.5c-.2 0-.5.1-.7.4-.3.3-.9.9-.9 2.1s.9 2.5 1 2.7c.1.2 1.8 2.9 4.5 3.9 2.2.8 2.6.7 3.1.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.2-.2-.5-.3l-1.6-.8c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.5.1-.2-.1-1-.4-1.9-1.2-.7-.6-1.2-1.4-1.3-1.6-.1-.2 0-.4.1-.5l.4-.4.2-.4c.1-.1 0-.3 0-.4l-.7-1.7c-.2-.4-.4-.4-.5-.4z" /></svg></a>
            </div>
          </div>
          <div><h2>Quick Links</h2><ul>
            <li><a href="/">Home</a></li><li><a href="/about">About Us</a></li><li><a href="/services">Our Services</a></li>
            <li><a href="/practice">Practice Questions</a></li><li><a href="/orders">My Orders</a></li>
          </ul></div>
          <div><h2>Services</h2><ul>
            <li><a href="/services/waec">WAEC Support</a></li><li><a href="/services/neco">NECO Support</a></li>
            <li><a href="/services/jamb">JAMB Support</a></li><li><a href="/services/midnight">Midnight Papers</a></li>
          </ul></div>
          <div><h2>Contact</h2><ul>
            <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
            <li><a href={contact.phoneHref}>{contact.phone}</a></li>
            <li>{contact.location}</li>
          </ul></div>
        </div>
        <div class="copy">
          <span>© {new Date().getFullYear()} EXAM KING HUB. All rights reserved.</span>
          <span><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></span>
        </div>
      </div></footer>
    </body>
  </html>}`
}
