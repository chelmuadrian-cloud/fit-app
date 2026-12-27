import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { catalogue } from './donnees/exercices'
import { commenceParLEffort, mouvement } from './scene3d'

it('chaque exercice animé existe, avec son mouvement en 3D', () => {
  const scene = readFileSync('public/3d/scene.js', 'utf8')
  const animes = [...catalogue().values()].filter((e) => mouvement(e.id))
  expect(animes.map((e) => e.id).sort()).toEqual(['developpe', 'fentes', 'gainage', 'pompes', 'rowing-halteres', 'souleve', 'squat', 'squat-corps', 'squat-halteres', 'tractions'])
  for (const e of animes) {
    const debut = scene.indexOf(`MOUV.${mouvement(e.id)}={`)
    expect(debut, e.id).toBeGreaterThan(0)
    // les bips et la 3D commencent par le même geste
    const fin = scene.indexOf('MOUV.', debut + 5)
    expect(scene.slice(debut, fin < 0 ? undefined : fin).split('at(')[0].includes('tire:1'), e.id).toBe(commenceParLEffort(e.id))
  }
})
