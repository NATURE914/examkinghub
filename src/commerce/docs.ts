import { describeRoute } from 'hono-openapi'

export function commerceOperation(
  tag: string,
  description: string,
  responses: Record<number, string>,
  schema?: Record<string, unknown>,
  parameters?: { name: string; in: 'path' | 'query'; required?: boolean; schema: { type: 'string' } }[],
) {
  return describeRoute({
    tags: [tag],
    description,
    parameters,
    responses: Object.fromEntries(Object.entries(responses).map(([code, description]) => [code, { description }])),
    ...(schema && { requestBody: { required: true, content: { 'application/json': { schema } } } }),
  })
}

export const orderIdParameter = [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }] as const
