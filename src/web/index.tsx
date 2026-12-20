import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { Layout } from './layout.js'
import { HomePage } from './public/home.js'
import { information } from './public/info.js'
import { ServicesPage } from './public/services.js'
import { LegalPage, legalPages } from './public/legal.js'
import { webAdminRoutes } from './admin/routes.js'
import { accountRoutes } from './auth/routes.js'
import { webOrderRoutes } from './orders/routes.js'
import { checkoutRoutes } from './checkout/routes.js'
import { practiceRoutes } from './practice/routes.js'

const assets = {
  '/assets/subject-picker.js': { url: new URL('../../public/assets/subject-picker.js', import.meta.url), type: 'application/javascript; charset=utf-8' },
  '/assets/site.js': { url: new URL('../../public/assets/site.js', import.meta.url), type: 'application/javascript; charset=utf-8' },
  '/assets/site.css': { url: new URL('../../public/assets/site.css', import.meta.url), type: 'text/css; charset=utf-8' },
  '/assets/exam-king.jpg': { url: new URL('../../public/assets/exam-king.jpg', import.meta.url), type: 'image/jpeg' },
  '/assets/htmx.min.js': { url: new URL('../../node_modules/htmx.org/dist/htmx.min.js', import.meta.url), type: 'application/javascript; charset=utf-8' },
}

export const webRoutes = new Hono()
  .get('/', c => c.html(<Layout title="Home" active="/"><HomePage /></Layout>))
  .get('/services', c => c.html(<Layout title="Examination Services" active="/services"><ServicesPage /></Layout>))
  .get('/study-resources', c => c.redirect('/practice', 301))
  .route('/', practiceRoutes)
  .route('/', checkoutRoutes)
  .route('/', accountRoutes)
  .route('/', webOrderRoutes)
  .route('/', webAdminRoutes)

for (const [path, { title, Page }] of Object.entries(information)) {
  webRoutes.get(path, c => c.html(<Layout title={title} active={path}><Page /></Layout>))
}

for (const [path, content] of Object.entries(legalPages)) {
  webRoutes.get(path, c => c.html(<Layout title={content.title} active={path}><LegalPage {...content} /></Layout>))
}

for (const [path, { url, type }] of Object.entries(assets)) {
  webRoutes.get(path, async c => {
    try {
      const bytes = await readFile(url)
      return new Response(new Uint8Array(bytes), {
        headers: { 'Content-Type': type, 'Cache-Control': 'public, max-age=3600' },
      })
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return c.notFound()
      throw error
    }
  })
}
