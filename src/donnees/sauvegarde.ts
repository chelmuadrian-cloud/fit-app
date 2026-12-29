import { lireDonnees, type Donnees } from './base'

/** 1 : profil. 2 : programme et exercices ajoutés. 3 : séances faites. 4 : achats et habits. 5 : buts atteints. 6 : semaine type et cardio. 7 : plusieurs programmes, objectifs et pesées. 8 : programme Hyrox. 9 : courses complètes. 10 : poids choisi, âge et taille. */
/* Les supersets et « 2 × » (version 0.18) sont facultatifs et ne changent pas le format : l'app fit-app-v2 ne lit les sauvegardes d'ici que jusqu'au format 10. */
export const FORMAT = 10
export type Sauvegarde = { app: 'fit-app'; format: number; creeLe: string } & Omit<Donnees, 'encours' | 'preferences' | 'bilan' | 'photo' | 'sauts'>

export const creerSauvegarde = (d: Omit<Donnees, 'encours' | 'preferences' | 'bilan' | 'photo' | 'sauts'>, maintenant = new Date()): Sauvegarde => ({
  app: 'fit-app', format: FORMAT, creeLe: maintenant.toISOString(), profil: d.profil, programme: d.programme, autres: d.autres, pesees: d.pesees, perso: d.perso, historique: d.historique, boutique: d.boutique, buts: d.buts,
})

export function nomFichier(d: Date): string {
  const n = (x: number) => String(x).padStart(2, '0')
  return `fit-app-sauvegarde-${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}.json`
}

/** Relit un fichier de sauvegarde, même ancien. Rien n'est modifié ici : l'app montre d'abord le contenu. */
export function lireSauvegarde(texte: string): { sauvegarde: Sauvegarde } | { erreur: string } {
  let x: Record<string, unknown>
  try {
    x = JSON.parse(texte)
  } catch {
    return { erreur: 'Ce fichier n’est pas une sauvegarde de fit-app.' }
  }
  if (!x || typeof x !== 'object' || x.app !== 'fit-app' || typeof x.format !== 'number') {
    return { erreur: 'Ce fichier n’est pas une sauvegarde de fit-app.' }
  }
  if (x.format > FORMAT) return { erreur: 'Cette sauvegarde vient d’une version plus récente. Mets d’abord l’app à jour.' }
  const d = lireDonnees(x)
  if (!d?.profil || typeof x.creeLe !== 'string' || Number.isNaN(Date.parse(x.creeLe))) {
    return { erreur: 'Cette sauvegarde est abîmée. Tes données actuelles n’ont pas changé.' }
  }
  return { sauvegarde: { app: 'fit-app', format: FORMAT, creeLe: x.creeLe, ...d } }
}
