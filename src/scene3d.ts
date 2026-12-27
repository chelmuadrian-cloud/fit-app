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
type Scene = { canvas: HTMLCanvasElement; textures: () => Promise<unknown>; montrer: (f: () => Etat3D) => void; arreter: () => void; photo: (e: { perso: 'f' | 'h' } & Decor, largeur: number, hauteur: number) => Promise<string> }
type Fenetre = { Scene3D?: { ouvrir: () => Promise<Scene> }; FIT3D_BASE?: string }

/** Les exercices animés, et le nom de leur mouvement. */
const MOUVEMENTS: Record<string, string> = {
  'squat-halteres': 'sqh', 'squat-corps': 'sqc', pompes: 'pompe4', gainage: 'gain4',
  squat: 'sqb', developpe: 'dc', souleve: 'sdt', tractions: 'trac', 'rowing-halteres': 'rowh', fentes: 'fente',
}
/** Ces exercices commencent par l'effort : la note haute sonne au départ, la note grave au retour. */
export const commenceParLEffort = (exercice: string) => ['souleve', 'tractions', 'rowing-halteres'].includes(exercice)
export const mouvement = (exercice: string): string | null => MOUVEMENTS[exercice] ?? null

let chargement: Promise<Scene> | null = null
export function ouvrirScene(): Promise<Scene> {
  chargement ??= (async () => {
    const f = window as Fenetre
    f.FIT3D_BASE = `${import.meta.env.BASE_URL}3d/`
    for (const nom of ['three.min', 'corps', 'moteur', 'scene', 'guide']) {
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
