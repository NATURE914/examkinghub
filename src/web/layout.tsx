import type { Child } from 'hono/jsx'
import { html } from 'hono/html'
import { Brand } from './components/brand.js'

const links = [
  ['/', 'Home'], ['/about', 'About Us'], ['/services', 'Our Services'],
  ['/services#exams', 'Exams'], ['/cards', 'Cards'], ['/contact', 'Contact'], ['/orders', 'My Orders'],
] as const

export function Layout({ title, active, children }: { title: string; active?: string; children: Child }) {
  return html`<!doctype html>${<html lang="en">
    <head>
      <meta charset="utf-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="theme-color" content="#061426" />
      <title>{title} | Exam King Hub</title>
      <link rel="stylesheet" href="/assets/site.css" />
      <script src="/assets/htmx.min.js" defer></script>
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
            <summary>Menu</summary>
            <nav aria-label="Main navigation">
              {links.map(([href, label]) => <a href={href} aria-current={active === href ? 'page' : undefined}>{label}</a>)}
            </nav>
          </details>
        </div>
      </header>
      <main id="main">{children}</main>
      <footer class="site-footer"><div class="wrap footer-row">
        <Brand />
        <nav aria-label="Footer"><a href="/services">Our Services</a><a href="/contact">Contact</a><a href="/privacy">Privacy</a><a href="/terms">Terms</a></nav>
      </div></footer>
    </body>
  </html>}`
}
