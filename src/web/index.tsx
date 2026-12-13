import { Hono } from 'hono'
import { Layout } from './layout'
import { HomePage } from './public/home'
import { InfoPage, information } from './public/info'
import { ServicesPage } from './public/services'
import { webAdminRoutes } from './admin/routes'
import { accountRoutes } from './auth/routes'
import { webOrderRoutes } from './orders/routes'
import { checkoutRoutes } from './checkout/routes'

const assets = {
  '/assets/subject-picker.js': new URL('../../public/assets/subject-picker.js', import.meta.url),
  '/assets/site.css': new URL('../../public/assets/site.css', import.meta.url),
  '/assets/exam-king.jpg': new URL('../../public/assets/exam-king.jpg', import.meta.url),
  '/assets/htmx.min.js': new URL('../../node_modules/htmx.org/dist/htmx.min.js', import.meta.url),
}

export const webRoutes = new Hono()
  .get('/', c => c.html(<Layout title="Home" active="/"><HomePage /></Layout>))
  .get('/services', c => c.html(<Layout title="Examination Services" active="/services"><ServicesPage /></Layout>))
  .route('/', checkoutRoutes)
  .route('/', accountRoutes)
  .route('/', webOrderRoutes)
  .route('/', webAdminRoutes)

for (const [path, content] of Object.entries(information)) {
  webRoutes.get(path, c => c.html(<Layout title={content.title} active={path}><InfoPage {...content} /></Layout>))
}

for (const [path, url] of Object.entries(assets)) {
  webRoutes.get(path, () => new Response(Bun.file(url), { headers: { 'Cache-Control': 'public, max-age=3600' } }))
}
