import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { acheter, BOUTIQUE_VIDE, decor, etoiles, gains, HABITS, lireBoutique, OBJETS, porter, possede, reunir, solde, totalGagne } from './boutique'
import type { SeanceFaite } from './seance'

const MIN = 60_000
/** Lundi 5 janvier 2026 = jour 0. */
const f = (jour: number, poids: number, n = 6, x: Partial<SeanceFaite> = {}, heure = 18, pas = 4): SeanceFaite => {
  const debut = new Date(2026, 0, 5 + jour, heure).getTime()
  return {
    id: `s${jour}h${heure}`, seance: 'a', nom: 'A', debut, fin: debut + (n + 1) * pas * MIN, ressenti: null,
    exercices: [{ exercice: 'squat', nom: 'Squat', unite: 'rep', series: Array.from({ length: n }, (_, k) => ({ poids, nombre: 8, le: debut + (k + 1) * pas * MIN })) }], ...x,
  }
}
const g = (h: SeanceFaite[]) => h.map((x) => gains(h).get(x.id)!)

describe('points', () => {
  it('10 par séance, 1 par série, 10 par record', () => {
    expect(g([f(0, 60), f(2, 62.5), f(7, 62.5)]).map((x) => [x.seance, x.series, x.records, x.total])).toEqual([[10, 6, 0, 16], [10, 6, 10, 26], [10, 6, 0, 16]])
  })
  it('soulever plus lourd ne rapporte pas plus sans record', () => expect(g([f(0, 200)])[0].total).toBe(16))
  it('20 par semaine tenue, une seule fois', () => {
    expect(g([f(0, 60), f(2, 60), f(4, 60), f(5, 60), f(7, 60)]).map((x) => x.semaine)).toEqual([0, 0, 20, 0, 0])
    const p = { prevu: { series: 6, jours: 2 } }
    // prévoir plus de jours ensuite n'enlève pas ce qui est gagné
    expect(g([f(0, 60, 6, p), f(2, 60, 6, p), f(4, 60, 6, { prevu: { series: 6, jours: 5 } })]).map((x) => x.semaine)).toEqual([0, 20, 0])
    // dimanche et lundi ne sont pas dans la même semaine
    expect(g([f(5, 60, 6, p), f(7, 60, 6, p)]).map((x) => x.semaine)).toEqual([0, 0])
  })
  it('refuse les séances trop courtes, trop vides, ou la deuxième du jour', () => {
    expect(g([f(0, 60, 6, {}, 18, 1)])[0]).toMatchObject({ total: 0, refus: 'courte' })
    expect(g([f(0, 60, 6, { prevu: { series: 13, jours: 3 } })])[0]).toMatchObject({ total: 0, refus: 'incomplete' })
    expect(g([f(0, 60, 6, { prevu: { series: 12, jours: 3 } })])[0].refus).toBe('')
    expect(g([f(0, 60, 6, {}, 8), f(0, 60, 9, {}, 18)]).map((x) => [x.refus, x.total])).toEqual([['jour', 0], ['', 19]])
    expect(g([f(0, 60, 9, {}, 8), f(0, 60, 6, {}, 18)]).map((x) => x.refus)).toEqual(['', 'jour'])
  })
  it('une pause ne fait rien perdre et une séance de plus ne baisse jamais le total', () => {
    const h = [f(0, 60), f(2, 65), f(4, 65)]
    const t = totalGagne(h)
    for (const x of [f(60, 40), f(4, 90, 3, {}, 9), f(1, 70), f(2, 60, 12, {}, 7)]) expect(totalGagne([...h, x])).toBeGreaterThanOrEqual(t)
    expect(totalGagne([...h, f(60, 40)])).toBeGreaterThan(t)
  })
  it('étoiles', () => expect([0, 299, 300, 900, 2000, 3999, 4000].map(etoiles)).toEqual([1, 1, 2, 3, 4, 4, 5]))
})

describe('boutique', () => {
  const h = Array.from({ length: 6 }, (_, i) => f(i * 2, 60))
  const [gourde] = OBJETS
  const rouge = HABITS.find((x) => x.id === 'haut-rouge')!
  it('achète une seule fois, seulement avec assez de points', () => {
    expect(acheter(BOUTIQUE_VIDE, gourde, [], 1)).toBe(BOUTIQUE_VIDE)
    const b = acheter(BOUTIQUE_VIDE, gourde, h, 1)
    expect(solde(h, b)).toBe(totalGagne(h) - 20)
    expect(acheter(b, gourde, h, 2)).toBe(b)
    expect(decor(b)).toMatchObject({ objets: ['gourde'], haut: '#1e2126' })
  })
  it('garde un achat même si les séances sont effacées', () => {
    const b = acheter(BOUTIQUE_VIDE, gourde, h, 1)
    expect(solde([], b)).toBe(0)
    expect(possede(b, 'gourde')).toBe(true)
  })
  it('porte un habit acheté, pas un autre', () => {
    expect(porter(BOUTIQUE_VIDE, rouge)).toBe(BOUTIQUE_VIDE)
    const b = acheter(BOUTIQUE_VIDE, rouge, h, 1)
    expect(decor(b).haut).toBe(rouge.couleur)
    expect(porter(b, HABITS[0]).haut).toBe('haut-noir')
  })
  it('réunit les achats à la restauration et refuse les données abîmées', () => {
    const a = acheter(BOUTIQUE_VIDE, gourde, h, 1), b = acheter(BOUTIQUE_VIDE, rouge, h, 2)
    expect(reunir(a, b)).toMatchObject({ haut: 'haut-rouge', achats: [{ id: 'haut-rouge' }, { id: 'gourde' }] })
    expect(lireBoutique(undefined)).toEqual(BOUTIQUE_VIDE)
    expect(lireBoutique(JSON.parse(JSON.stringify(a)))).toEqual(a)
    expect(lireBoutique({ achats: [{ id: 'gourde', prix: -5, le: 1 }], haut: 'haut-noir', bas: 'bas-noir' })).toBeNull()
  })
  it('chaque objet a son image et sa forme en 3D', () => {
    const scene = readFileSync('public/3d/scene.js', 'utf8')
    for (const o of OBJETS) {
      expect(existsSync(`public/boutique/${o.id}.webp`), o.id).toBe(true)
      expect(scene).toContain(`\n ${o.id}:()=>`)
    }
  })
})
