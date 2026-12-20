import { readFile } from 'node:fs/promises'
import { Hono } from 'hono'
import { Layout } from './layout.js'
import { assetFiles } from './assets.js'
import { HomePage } from './public/home.js'
import { information } from './public/info.js'
import { ServicesPage } from './public/services.js'
import { LegalPage, legalPages } from './public/legal.js'
import { webAdminRoutes } from './admin/routes.js'
import { accountRoutes } from './auth/routes.js'
import { webOrderRoutes } from './orders/routes.js'
import { checkoutRoutes } from './checkout/routes.js'
import { practiceRoutes } from './practice/routes.js'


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

for (const [path, { url, type }] of Object.entries(assetFiles)) {
  webRoutes.get(path, async c => {
    try {
      const bytes = await readFile(url)
      return new Response(new Uint8Array(bytes), {
        headers: { 'Content-Type': type, 'Cache-Control': new URL(c.req.url).searchParams.has('v') ? 'public, max-age=31536000, immutable' : 'public, max-age=3600' },
      })
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return c.notFound()
      throw error
    }
  })
}
