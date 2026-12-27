export const ECRANS = [
  { id: 'salle', nom: 'Ma salle' },
  { id: 'programme', nom: 'Programme' },
  { id: 'progres', nom: 'Progrès' },
  { id: 'moi', nom: 'Moi' },
] as const

export type Ecran = (typeof ECRANS)[number]['id']

/** L'écran est dans l'adresse (#/programme) : le bouton retour du téléphone fonctionne. */
export const lireEcran = (hash: string): Ecran =>
  ECRANS.find((e) => hash === `#/${e.id}`)?.id ?? 'salle'
