import { Hono } from 'hono'
import { generateSpecs } from 'hono-openapi'
import { Scalar } from '@scalar/hono-api-reference'
import { auth } from './lib/auth.js'
import { catalogRoutes } from './commerce/catalog.routes.js'
import { ordersRoutes } from './commerce/orders.routes.js'
import { paymentsRoutes } from './commerce/payments.routes.js'

import { webRoutes } from './web/index.js'

const app = new Hono()
app.route('/', webRoutes)
app.route('/', catalogRoutes)
app.route('/', ordersRoutes)
app.route('/', paymentsRoutes)

const authBasePath = '/api/auth'
app.on(['POST', 'GET'], `${authBasePath}/*`, (c) => auth.handler(c.req.raw))

app.get('/openapi', async (c) => {
  const apiSpec = await generateSpecs(app, {
    documentation: {
      info: {
        title: 'Exam King API',
        version: '1.0.0',
        description: 'Exam services, checkout, and payment fulfillment',
      },
      servers: [
        { url: process.env.COMMERCE_API_ORIGIN ?? 'http://localhost:3000', description: 'Local Server' },
      ],
    },
  }, c)
  const authSpec = await auth.api.generateOpenAPISchema()
  const authPaths = Object.fromEntries(
    Object.entries(authSpec.paths)
      .filter(([path]) => path !== '/open-api/generate-schema')
      .map(([path, methods]) => [
        `${authBasePath}${path}`,
        Object.fromEntries(Object.entries(methods).map(([method, operation]) => [
          method,
          { ...operation, tags: ['Authentication'] },
        ])),
      ])
  )

  return c.json({
    ...apiSpec,
    openapi: authSpec.openapi,
    tags: [...(apiSpec.tags ?? []), { name: 'Authentication' }],
    paths: { ...apiSpec.paths, ...authPaths },
    components: {
      ...apiSpec.components,
      schemas: { ...apiSpec.components?.schemas, ...authSpec.components.schemas },
      securitySchemes: {
        ...apiSpec.components?.securitySchemes,
        ...authSpec.components.securitySchemes,
      },
    },
  })
})

app.get('/scalar', Scalar({ pageTitle: 'API Documentation', url: '/openapi' }))


export default app
