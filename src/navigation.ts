export const ECRANS = [
  { id: 'salle', nom: 'Ma salle' },
  { id: 'programme', nom: 'Programme' },
  { id: 'progres', nom: 'Progrès' },
  { id: 'moi', nom: 'Moi' },
] as const

export type Ecran = (typeof ECRANS)[number]['id']

/** questions : le parcours du début. modifier : une seule question, ouverte depuis Moi. */
export type Lieu = { ecran: Ecran; page?: string[] } | { seance: 'encours' } | { fin: string } | { questions: number } | { modifier: number }

export const NOMBRE_QUESTIONS = 6

/** L'écran est dans l'adresse (#/programme, #/questions/2) : le bouton retour du téléphone fonctionne. */
export function lireAdresse(hash: string): Lieu {
  const m = /^#\/(questions|modifier)\/([1-9])$/.exec(hash)
  if (m && Number(m[2]) <= NOMBRE_QUESTIONS) {
    return m[1] === 'questions' ? { questions: Number(m[2]) } : { modifier: Number(m[2]) }
  }
  if (hash === '#/seance') return { seance: 'encours' }
  const f = /^#\/seance\/fin\/([a-z0-9]+)$/.exec(hash)
  if (f) return { fin: f[1] }
  // pages du programme : #/programme/seance/ID, #/programme/ligne/ID/ID…
  const p = /^#\/programme\/([a-z0-9/-]+)$/.exec(hash)
  if (p) return { ecran: 'programme', page: p[1].split('/') }
  if (hash === '#/progres/bilan') return { ecran: 'progres', page: ['bilan'] }
  if (hash === '#/moi/effacer') return { ecran: 'moi', page: ['effacer'] }
  const o = /^#\/moi\/objectif(?:\/([0-2]))?$/.exec(hash)
  if (o) return { ecran: 'moi', page: o[1] ? ['objectif', o[1]] : ['objectif'] }
  if (hash === '#/salle/boutique' || hash === '#/salle/trophees') return { ecran: 'salle', page: [hash.slice(8)] }
  const g = /^#\/progres\/((?:seance|exercice)\/[a-z0-9-]+)$/.exec(hash)
  if (g) return { ecran: 'progres', page: g[1].split('/') }
  return { ecran: ECRANS.find((e) => hash === `#/${e.id}`)?.id ?? 'salle' }
}

export const aller = (ou: string) => {
  location.hash = `#/${ou}`
}
/** Comme aller, mais le bouton retour du téléphone ne revient pas sur l'écran quitté. */
export const remplacerPar = (ou: string) => {
  location.replace(`#/${ou}`)
}
