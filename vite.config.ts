import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'
import { ecrireServiceWorker } from './src/hors-ligne/modele.ts'

export const BASE = '/fit-app/'
const version = JSON.parse(readFileSync('package.json', 'utf8')).version as string

/** Écrit sw.js à la fin de la construction, avec la liste exacte des fichiers à garder hors ligne. */
function horsLigne(): Plugin {
  return {
    name: 'fit-app-hors-ligne',
    apply: 'build',
    generateBundle(_options, bundle) {
      const empreinte = createHash('sha256')
      const fichiers: string[] = []
      for (const [nom, f] of Object.entries(bundle)) {
        fichiers.push(nom)
        empreinte.update(nom).update(f.type === 'chunk' ? f.code : f.source)
      }
      for (const e of readdirSync('public', { recursive: true, withFileTypes: true })) {
        if (!e.isFile()) continue
        const chemin = `${e.parentPath}/${e.name}`
        fichiers.push(chemin.replace(/^public\//, ''))
        empreinte.update(chemin).update(readFileSync(chemin))
      }
      // seuls les alphabets latins servent à l'app
      const utiles = fichiers.filter((n) => !/-(cyrillic|greek|vietnamese)/.test(n)).sort()
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: ecrireServiceWorker(BASE, empreinte.digest('hex').slice(0, 10), utiles) })
    },
  }
}

export default defineConfig({
  base: BASE,
  plugins: [react(), horsLigne()],
  define: { __VERSION__: JSON.stringify(version) },
})
