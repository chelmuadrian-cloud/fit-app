/** Relie l'app à la salle en 3D (public/3d). Tout se charge à la première séance guidée, puis reste sur le téléphone. */
export type Etat3D = {
  id: string
  suivant?: string | null
  perso: 'f' | 'h'
  phase: 'prep' | 'serie' | 'repos'
  /** Secondes depuis le début de la phase, et avant la suite. */
  t: number
  reste: number
  tempo: number
} & Decor
/** Les objets achetés et la couleur des habits. */
type Decor = { objets: string[]; haut: string; bas: string }
/** La salle qu'on tourne au doigt, posée dans un élément. cadrage : la place de l'image dans le cadre, comme object-position. */
type SalleTournante = { rafraichir: () => void; arreter: () => void }
type Hote = HTMLElement & { cadrage?: () => [number, number] }
type Scene = { tourner: (hote: Hote, lire: () => { perso: 'f' | 'h' } & Decor, surTour: () => void) => SalleTournante; canvas: HTMLCanvasElement; textures: () => Promise<unknown>; montrer: (f: () => Etat3D) => void; arreter: () => void; photo: (e: { perso: 'f' | 'h' } & Decor, largeur: number, hauteur: number) => Promise<string> }
type Fenetre = { Scene3D?: { ouvrir: () => Promise<Scene> }; FIT3D_BASE?: string }

/** Chaque exercice du catalogue, et le nom de son mouvement dans public/3d. */
const MOUVEMENTS: Record<string, string> = {
  squat: 'sqb', presse: 'press', goblet: 'goblet', 'squat-halteres': 'sqh', 'squat-corps': 'sqc', fentes: 'fente', 'montees-banc': 'step', 'fentes-corps': 'fentec',
  souleve: 'sdt', 'souleve-roumain': 'sdtr', 'hip-thrust': 'hip', swing: 'swing', pont: 'pont', mollets: 'mollets',
  developpe: 'dc', 'developpe-halteres': 'dch', 'developpe-incline': 'incl', pompes: 'pompe4', militaire: 'mil', 'militaire-elastique': 'mile', 'pompes-pike': 'pike',
  'rowing-barre': 'row', 'tirage-horizontal': 'tirh', 'rowing-halteres': 'rowh', 'rowing-elastique': 'rowe', superman: 'sup', 'tirage-vertical': 'tirv', tractions: 'trac',
  elevations: 'lat', curl: 'curl', 'curl-elastique': 'curle', 'triceps-poulie': 'tri', 'dips-banc': 'dips', gainage: 'gain4', 'releve-jambes': 'jambes',
  course: 'run', velo: 'velo', corde: 'corde', skierg: 'ski', 'sled-push': 'spush', 'sled-pull': 'spull', 'burpee-saut': 'burpee', rameur: 'rameur', farmers: 'farm', 'fentes-sac': 'fentesac', 'wall-balls': 'wall',
  'tapis-marche': 'marche', 'tapis-course': 'tapis', elliptique: 'elliptique', escalier: 'escalier', 'rameur-duree': 'rameur', 'skierg-duree': 'ski', 'course-duree': 'run',
}
/** Ces mouvements commencent par l'effort : la note haute sonne au départ, la note grave au retour. */
const TIRER = ['sdt', 'trac', 'rowh', 'step', 'hip', 'swing', 'pont', 'mollets', 'mil', 'mile', 'lat', 'row', 'tirh', 'rowe', 'tirv', 'jambes', 'sup', 'curl', 'curle', 'tri']
export const commenceParLEffort = (exercice: string) => TIRER.includes(MOUVEMENTS[exercice])
export const mouvement = (exercice: string): string | null => MOUVEMENTS[exercice] ?? null

let chargement: Promise<Scene> | null = null
export function ouvrirScene(): Promise<Scene> {
  chargement ??= (async () => {
    const f = window as Fenetre
    f.FIT3D_BASE = `${import.meta.env.BASE_URL}3d/`
    for (const nom of ['three.min', 'corps', 'moteur', 'scene', 'exercices', 'guide']) {
      await new Promise<void>((ok, non) => {
        const s = document.createElement('script')
        s.src = `${f.FIT3D_BASE}${nom}.js`
        s.onload = () => ok()
        s.onerror = () => non(new Error(`3D : ${nom} manque`))
        document.head.append(s)
      })
    }
    return f.Scene3D!.ouvrir()
  })()
  chargement.catch(() => {
    chargement = null
  })
  return chargement
}
