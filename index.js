// Vercel entrypoint. `bun run build` compiles src/ (including the .tsx pages) into dist/.
// The source entry is src/main.ts (not src/index.ts) so Vercel picks this file instead,
// and this file imports hono itself because Vercel's Hono preset requires that.
import { Hono } from 'hono'
import app from './dist/main.js'

export default new Hono().route('/', app)
