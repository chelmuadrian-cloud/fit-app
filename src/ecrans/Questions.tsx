import { useEffect, useRef, useState, type ReactNode } from 'react'
import { DUREES, JOURS, LIEUX, MACHINES, MATERIEL, NIVEAUX, OBJECTIFS, PERSONNAGES, type Brouillon, type Profil } from '../donnees/profil'

const cles = <T extends object>(o: T) => Object.keys(o) as (keyof T)[]

function Choix({ actif, onClick, children, multiple, className = '' }: { actif: boolean; onClick: () => void; children: ReactNode; multiple?: boolean; className?: string }) {
  return (
    <button type="button" role={multiple ? 'checkbox' : 'radio'} aria-checked={actif} className={`choix ${className}`} onClick={onClick}>
      {children}
    </button>
  )
}

function Liste<T extends Record<string, { nom: string; aide: string }>>({ de, valeur, choisir }: { de: T; valeur?: keyof T; choisir: (x: keyof T) => void }) {
  return cles(de).map((k) => (
    <Choix key={String(k)} actif={valeur === k} onClick={() => choisir(k)}>
      <b>{de[k].nom}</b>
      <span>{de[k].aide}</span>
    </Choix>
  ))
}

const TITRES = [
  'Quel est ton objectif ?', 'Depuis quand t’entraînes-tu ?', 'Où t’entraînes-tu ?',
  'Combien de jours par semaine ?', 'Combien de temps par séance ?', 'Choisis ton personnage',
]

export const complete = (n: number, b: Brouillon): boolean =>
  [b.objectif, b.niveau, b.lieu, b.jours, b.duree, b.personnage][n - 1] !== undefined

export function Question({ n, depart, modifier, surSuite, surRetour }: {
  n: number
  depart: Brouillon
  modifier?: boolean
  surSuite: (b: Brouillon) => void
  surRetour: () => void
}) {
  const [b, setB] = useState<Brouillon>({ jours: 3, materiel: [], ...depart })
  const titre = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    titre.current?.focus()
  }, [])
  const mettre = (x: Brouillon) => setB((a) => ({ ...a, ...x }))
  const basculer = (m: Profil['materiel'][number]) =>
    mettre({ materiel: b.materiel!.includes(m) ? b.materiel!.filter((x) => x !== m) : [...b.materiel!, m] })

  return (
    <div className="question">
      <header>
        <button type="button" className="retour" onClick={surRetour}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
          {modifier ? 'Annuler' : 'Retour'}
        </button>
        {!modifier && <span className="note">{n <= 5 ? `Question ${n} sur 5` : 'Pour finir'}</span>}
      </header>
      {!modifier && <div className="avance" aria-hidden="true"><i style={{ width: `${(n / 6) * 100}%` }} /></div>}
      <main>
        <h1 ref={titre} tabIndex={-1} id="titre">{TITRES[n - 1]}</h1>
        <div role="radiogroup" aria-labelledby="titre" className={n === 4 || n === 5 ? 'grille' : n === 6 ? 'personnages' : 'liste'}>
          {n === 1 && <Liste de={OBJECTIFS} valeur={b.objectif} choisir={(objectif) => mettre({ objectif })} />}
          {n === 2 && <Liste de={NIVEAUX} valeur={b.niveau} choisir={(niveau) => mettre({ niveau })} />}
          {n === 3 && <Liste de={LIEUX} valeur={b.lieu} choisir={(lieu) => mettre({ lieu })} />}
          {n === 4 && JOURS.map((j) => <Choix key={j} actif={b.jours === j} onClick={() => mettre({ jours: j })}><b>{j}</b><span>jours</span></Choix>)}
          {n === 5 && DUREES.map((d) => <Choix key={d} actif={b.duree === d} onClick={() => mettre({ duree: d })}><b>{d}</b><span>minutes</span></Choix>)}
          {n === 6 && cles(PERSONNAGES).map((p) => (
            <Choix key={p} actif={b.personnage === p} onClick={() => mettre({ personnage: p })}>
              <img src={`${import.meta.env.BASE_URL}${p}.webp`} alt="" width="450" height="700" />
              <b>{PERSONNAGES[p]}</b>
            </Choix>
          ))}
        </div>
        {n === 3 && b.lieu === 'maison' && (
          <div className="materiel" role="group" aria-labelledby="mat">
            <h2 id="mat">Coche ce que tu as</h2>
            <p className="note">Rien ? Continue, on utilisera le poids du corps.</p>
            <h3>Machines</h3>
            <div className="grille deux">
              {MACHINES.map((m) => <Choix key={m} multiple actif={b.materiel!.includes(m)} onClick={() => basculer(m)}>{MATERIEL[m]}</Choix>)}
            </div>
            <h3>Petit matériel</h3>
            <div className="grille deux">
              {cles(MATERIEL).filter((m) => !MACHINES.includes(m)).map((m) => <Choix key={m} multiple actif={b.materiel!.includes(m)} onClick={() => basculer(m)}>{MATERIEL[m]}</Choix>)}
            </div>
          </div>
        )}
      </main>
      <footer>
        <button type="button" className="principal" disabled={!complete(n, b)} onClick={() => surSuite(b)}>
          {modifier ? 'Enregistrer' : n === 6 ? 'Terminer' : 'Continuer'}
        </button>
      </footer>
    </div>
  )
}
