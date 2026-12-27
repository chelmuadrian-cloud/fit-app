export type Telephone = 'iphone' | 'android' | 'autre'

export function quelTelephone(agent: string, tactile = 0): Telephone {
  if (/android/i.test(agent)) return 'android'
  // un iPad récent se présente comme un Mac, mais il a un écran tactile
  if (/iphone|ipad|ipod/i.test(agent) || (/macintosh/i.test(agent) && tactile > 1)) return 'iphone'
  return 'autre'
}

export const ETAPES_INSTALLATION: Record<Telephone, string[]> = {
  iphone: ['Ouvre cette page dans Safari.', 'Touche le bouton Partager (le carré avec une flèche).', 'Choisis « Sur l’écran d’accueil », puis « Ajouter ».'],
  android: ['Ouvre cette page dans Chrome.', 'Touche le menu ⋮ en haut à droite.', 'Choisis « Ajouter à l’écran d’accueil », puis « Installer ».'],
  autre: ['Ouvre cette adresse sur ton téléphone.', 'iPhone : dans Safari, Partager, puis « Sur l’écran d’accueil ».', 'Android : dans Chrome, menu ⋮, puis « Ajouter à l’écran d’accueil ».'],
}
