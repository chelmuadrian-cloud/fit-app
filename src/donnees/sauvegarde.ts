import { lireProfil, type Profil } from './profil'

export const FORMAT = 1
export type Sauvegarde = { app: 'fit-app'; format: number; creeLe: string; profil: Profil }

export const creerSauvegarde = (profil: Profil, maintenant = new Date()): Sauvegarde => ({
  app: 'fit-app', format: FORMAT, creeLe: maintenant.toISOString(), profil,
})

export function nomFichier(d: Date): string {
  const n = (x: number) => String(x).padStart(2, '0')
  return `fit-app-sauvegarde-${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}.json`
}

/** Relit un fichier de sauvegarde. Rien n'est modifié ici : l'app montre d'abord le contenu. */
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
  const profil = lireProfil(x.profil)
  if (!profil || typeof x.creeLe !== 'string' || Number.isNaN(Date.parse(x.creeLe))) {
    return { erreur: 'Cette sauvegarde est abîmée. Tes données actuelles n’ont pas changé.' }
  }
  return { sauvegarde: { app: 'fit-app', format: FORMAT, creeLe: x.creeLe, profil } }
}
