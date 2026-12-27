/** Les bips validés le 27 décembre 2026 : note carrée, courte, qui s'entend à 2 mètres. */
export type Bip = { dans: number; note: number; duree: number }

let contexte: AudioContext | null = null
let prevus: { fin: OscillatorNode; debut: number }[] = []

/** À appeler pendant un toucher : les téléphones n'autorisent le son qu'à ce moment. Rend true si le son vient de repartir. */
export async function reveillerSon(): Promise<boolean> {
  try {
    // « ambient » laisse jouer la musique de la personne
    const s = (navigator as { audioSession?: { type: string } }).audioSession
    if (s) s.type = 'ambient'
  } catch { /* réglage absent sur ce téléphone */ }
  try {
    if (!contexte || contexte.state === 'closed') contexte = new AudioContext()
    if (contexte.state === 'running') return false
    await contexte.resume()
    return true
  } catch {
    return false
  }
}

export function programmer(bips: Bip[]) {
  taire()
  const c = contexte
  if (!c || c.state !== 'running') return
  for (const b of bips) {
    if (b.dans < 0) continue
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + b.dans
    o.type = 'square'
    o.frequency.value = b.note
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.45, t + 0.008)
    g.gain.setValueAtTime(0.45, t + b.duree - 0.02)
    g.gain.linearRampToValueAtTime(0, t + b.duree)
    o.connect(g).connect(c.destination)
    o.start(t)
    o.stop(t + b.duree + 0.02)
    prevus.push({ fin: o, debut: t })
  }
}

/** Annule les bips à venir. Celui qui sonne va jusqu'au bout. */
export function taire() {
  const t = contexte?.currentTime ?? 0
  for (const p of prevus) if (p.debut > t + 0.01) try { p.fin.stop(0) } catch { /* déjà fini */ }
  prevus = []
}

const decompte = (dans: number): Bip[] => [
  ...[3, 2, 1].map((k) => ({ dans: dans - k, note: 880, duree: 0.14 })),
  { dans, note: 1320, duree: 0.6 },
]
export const bipsRepos = (reste: number): Bip[] => [{ dans: reste - 10, note: 660, duree: 0.3 }, ...decompte(reste)].filter((b) => b.dans >= 0)
/** Exercice en secondes : départ, minimum atteint, maximum atteint. */
export const bipsChrono = (depart: number, min: number, max: number): Bip[] =>
  [...decompte(depart), ...(min < max ? [{ dans: depart + min, note: 990, duree: 0.16 }] : []), { dans: depart + max, note: 660, duree: 0.7 }].filter((b) => b.dans >= 0)
/** Mode Guidé : une note haute pour l'effort, une grave pour le retour freiné, une longue à la fin. effort : l'exercice commence par l'effort (tirer). */
export const bipsRepetitions = (depart: number, nombre: number, tempo: number, effort = false): Bip[] =>
  [
    ...decompte(depart),
    ...Array.from({ length: nombre }, (_, k) => [
      ...(k ? [{ dans: depart + k * tempo, note: effort ? 990 : 440, duree: 0.16 }] : []),
      { dans: depart + (k + 0.55) * tempo, note: effort ? 440 : 990, duree: 0.16 },
    ]).flat(),
    { dans: depart + nombre * tempo, note: 660, duree: 0.7 },
  ].filter((b) => b.dans >= 0)
