import { expect, it } from 'vitest'
import { appliquer, lireDonnees, VIDE } from './base'
import { catalogue } from './exercices'
import { EXERCICES_PRETS, persoPret, programmePret } from './pret'
import { lireProgramme } from './programme'
import { creerSauvegarde, lireSauvegarde } from './sauvegarde'
import { commencer, seriefinie } from './seance'

const profil = { objectif: 'muscle', niveau: 'moyen', lieu: 'salle', materiel: [], jours: 3, duree: 60, personnage: 'homme', cibles: [] } as const
const p = programmePret('Essai', lireDonnees({ profil })!.profil!)
it('trois séances, 26 exercices, et des supersets de deux qui restent entiers à la relecture', () => {
  const cat = catalogue(EXERCICES_PRETS)
  expect(p.seances.map((s) => s.exercices.length)).toEqual([8, 8, 10])
  expect(p.seances.map((s) => new Set(s.exercices.map((l) => l.groupe).filter(Boolean)).size)).toEqual([3, 4, 5])
  expect(lireProgramme(JSON.parse(JSON.stringify(p)), cat)).toEqual(p)
  const ids = p.seances.flatMap((s) => s.exercices.map((l) => l.exercice))
  expect(new Set(ids).size).toBe(26)
  expect(EXERCICES_PRETS.every((e) => ids.includes(e.id) && e.nom.length <= 40)).toBe(true)
})
it('s’ajoute sans rien enlever, deux fois sans doublon, et passe dans une sauvegarde', () => {
  const mien = { id: 'perso-mien', nom: 'À moi', muscle: 'dos', materiel: 'salle', unite: 'rep' } as const
  const renomme = { ...EXERCICES_PRETS[1], nom: 'Mes dips' }
  const d = appliquer({ ...VIDE, perso: [mien, renomme] }, persoPret({ perso: [mien, renomme] }))
  expect(d.perso.slice(0, 2)).toEqual([mien, renomme])
  expect(d.perso).toHaveLength(1 + EXERCICES_PRETS.length)
  expect(persoPret(d).perso).toEqual(d.perso)
  const r = lireSauvegarde(JSON.stringify(creerSauvegarde(lireDonnees({ profil, programme: p, perso: d.perso })!)))
  expect('sauvegarde' in r && r.sauvegarde.programme).toEqual(p)
})
it('la séance passe d’un exercice du superset à l’autre', () => {
  const e = seriefinie(commencer(p.seances[0], catalogue(EXERCICES_PRETS), [], 'x', 1000), [], 2000)
  expect([e.i, e.phase]).toEqual([1, 'serie'])
})
