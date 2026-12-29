import type { Donnees, Ecriture } from './base'
import type { Perso } from './exercices'
import { nouvelId, signature, type Ligne, type Programme } from './programme'
import type { Profil } from './profil'

/**
 * Essai (demande du 29 décembre 2026) : un programme prêt, en supersets, trois séances sans jours fixes.
 * Les exercices absents du catalogue s'ajoutent comme ceux que la personne crée elle-même : sans dessin ni animation,
 * et fit-app-v2 sait déjà les lire. Leurs identifiants ne changent jamais. Aucun poids n'est donné : chacun met le sien.
 */
const p = (id: string, nom: string, muscle: Perso['muscle'], materiel: Perso['materiel'] = 'salle'): Perso => ({ id: `perso-pret-${id}`, nom, muscle, materiel, unite: 'rep' })
export const EXERCICES_PRETS: Perso[] = [
  p('curl-incline', 'Curl incliné haltères', 'biceps', 'halteres'),
  p('dips', 'Dips lestés', 'pectoraux'),
  p('curl-pupitre', 'Curl pupitre à la poulie', 'biceps'),
  p('elevations-poulie', 'Élévations latérales à la poulie', 'epaules'),
  p('ecartes-inclines', 'Écartés inclinés haltères', 'pectoraux', 'halteres'),
  p('curl-marteau', 'Curl marteau, drop set', 'biceps', 'halteres'),
  p('triceps-tete', 'Extension triceps au-dessus de la tête', 'triceps'),
  p('triceps-inverse', 'Extension triceps, prise inversée', 'triceps'),
  p('pull-over', 'Pull-over à la poulie', 'dos'),
  p('tirage-serre', 'Tirage vertical, large puis serré', 'dos'),
  p('lombaires', 'Extension lombaire au banc', 'dos'),
  p('leg-curl', 'Leg curl', 'ischios'),
  p('oiseau-poulie', 'Oiseau à la poulie', 'epaules'),
  p('squat-bulgare', 'Squat bulgare', 'cuisses', 'halteres'),
  p('shrug', 'Haussements d’épaules (shrug)', 'dos'),
  // la v1 n'a pas « Avant-bras » : le muscle le plus proche, en attendant fit-app-v2
  p('poignets-extension', 'Extension des poignets', 'biceps'),
  p('mollets-machine', 'Mollets à la machine', 'mollets'),
  p('leg-extension', 'Leg extension', 'cuisses'),
  p('poignets-flexion', 'Flexion des poignets', 'biceps'),
]

export const NOM_PRET = 'Chest, Back, Leg'
/** Chaque liste est un superset. « 2 » devant : un haltère dans chaque main. « + » : un exercice ajouté ci-dessus. */
const SEANCES: [string, string[]][] = [
  ['Chest day', ['2developpe-incline 2+curl-incline', '+dips +curl-pupitre', '+elevations-poulie 2+ecartes-inclines', 'militaire', '2+curl-marteau']],
  ['Back day', ['tirage-vertical +triceps-tete', 'rowing-barre +triceps-inverse', 'tirage-horizontal +pull-over', '+tirage-serre +lombaires']],
  ['Leg day', ['+leg-curl +oiseau-poulie', '2+squat-bulgare +shrug', 'hip-thrust +poignets-extension', 'souleve +mollets-machine', '+leg-extension +poignets-flexion']],
]

function lignes(x: string): Ligne[] {
  const ids = x.split(' '), groupe = nouvelId()
  return ids.map((y) => {
    const deux = y.startsWith('2'), nom = deux ? y.slice(1) : y
    return {
      id: nouvelId(), exercice: nom.startsWith('+') ? `perso-pret-${nom.slice(1)}` : nom, series: 4, min: 8, max: 12, repos: 75,
      ...(deux && { deux: true as const }), ...(ids.length > 1 && { groupe }),
    }
  })
}

export const programmePret = (nom: string, profil: Profil): Programme => ({
  id: nouvelId(), nom, base: signature(profil), plan: [],
  seances: SEANCES.map(([titre, l]) => ({ id: nouvelId(), nom: titre, exercices: l.flatMap(lignes) })),
})
/** Les exercices à ajouter : ceux que la personne a déjà gardent le nom qu'elle leur a donné. Tout s'enregistre ensemble. */
export const persoPret = (d: Pick<Donnees, 'perso'>): Pick<Ecriture, 'perso'> => ({ perso: [...d.perso, ...EXERCICES_PRETS.filter((e) => !d.perso.some((x) => x.id === e.id))] })
