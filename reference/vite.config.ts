import { defineConfig, type Plugin } from 'vite'
import { compile } from '@riotjs/compiler'

// Riot 9 plugin, about 15 lines: compile every .riot single-file component
// through @riotjs/compiler and hand the generated ESM back to Vite.
function riot(): Plugin {
  return {
    name: 'riot',
    transform(code, id) {
      if (!id.endsWith('.riot')) return null
      const output = compile(code, { file: id })
      return { code: output.code, map: output.map as any }
    },
  }
}

export default defineConfig({
  plugins: [riot()],
  server: { port: 4173, strictPort: true },
  preview: { port: 4173, strictPort: true },
  build: { target: 'es2022' },
})
