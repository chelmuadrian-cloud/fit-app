import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { EXERCICES } from './donnees/exercices'
import { commenceParLEffort, mouvement } from './scene3d'

const code = readFileSync('public/3d/scene.js', 'utf8') + readFileSync('public/3d/exercices.js', 'utf8')
/** Le texte qui définit un mouvement, jusqu'au suivant. */
const definition = (id: string) => {
  const debut = Math.max(code.indexOf(`MOUV.${id}={`), code.indexOf(`mv('${id}',`), code.indexOf(`M.${id}={`))
  if (debut < 0) return ''
  const fin = code.slice(debut + 5).search(/MOUV\.\w+=\{|mv\('|\nM\.\w+=\{/)
  return code.slice(debut, fin < 0 ? undefined : debut + 5 + fin)
}

it('chaque exercice du catalogue a son mouvement en 3D', () => {
  for (const e of EXERCICES) {
    expect(mouvement(e.id), e.id).toBeTruthy()
    expect(definition(mouvement(e.id)!), e.id).not.toBe('')
  }
})
it('les bips et la 3D commencent par le même geste', () => {
  for (const e of EXERCICES.filter((x) => x.unite === 'rep')) {
    expect(/tire:1|con:1/.test(definition(mouvement(e.id)!)), e.id).toBe(commenceParLEffort(e.id))
  }
})
it('les durées et les distances ont leur propre rythme', () => {
  for (const e of EXERCICES.filter((x) => x.unite !== 'rep' && x.id !== 'gainage')) expect(definition(mouvement(e.id)!), e.id).toContain('libre:1')
})
