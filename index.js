// Vercel entrypoint. `bun run build` compiles src/ (including the .tsx pages) into dist/.
// The source entry is src/main.ts (not src/index.ts) so Vercel picks this file instead.
export { default } from './dist/main.js'
