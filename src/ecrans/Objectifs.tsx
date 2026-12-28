import { useState, type FormEvent } from 'react'
import type { Donnees, Ecriture } from '../donnees/base'
import { actuel, avisCible, noterPesee, POIDS, refusCible, suiviCible } from '../donnees/objectifs'
import { BUTS, CIBLES_MAX, type But, type Cible } from '../donnees/profil'
import { dateCourte } from '../donnees/progres'
import { texteNombre } from '../donnees/seance'
import { aller } from '../navigation'
import { Page } from './Programme'
import { Nombre } from './Seance'

const unite = (q: But['quoi']) => BUTS[q].unite
type Ecrire = (x: Ecriture, a?: { texte: string; refaire: Ecriture }) => void

/** Une barre par objectif : départ, aujourd'hui, cible. */
export function Barres({ d, lien }: { d: Donnees; lien?: boolean }) {
  return (
    <>
      {d.profil!.cibles.map((c, i) => {
        const s = suiviCible(c, d.historique, d.pesees), pesee = c.quoi === 'poids' && d.pesees.at(-1)
        const titre = <><b>{BUTS[c.quoi].nom}</b><span>{s.atteint ? 'Atteint' : `${s.actuel ? `${texteNombre(s.actuel)} ${c.quoi === 'poids' ? 'vers' : 'sur'} ` : ''}${texteNombre(c.valeur)}\u00a0${unite(c.quoi)}`}</span></>
        const notes = [c.depart > 0 && `Départ ${texteNombre(c.depart)}\u00a0${unite(c.quoi)}`, pesee && `pesée du ${dateCourte(pesee.le)}`].filter(Boolean).join(', ')
        return (
          <div className="cible" key={c.quoi}>
            {lien ? <a href={`#/moi/objectif/${i}`}>{titre}</a> : <a>{titre}</a>}
            <div className="avance large" role="progressbar" aria-label={`Avancement : ${BUTS[c.quoi].nom}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(s.part * 100)}><i style={{ width: `${s.part * 100}%` }} /></div>
            {notes && <p className="note">{notes}</p>}
            {lien && !s.atteint && avisCible(c, s.actuel, d.programme).map((x) => <p key={x} className="note">{x}</p>)}
          </div>
        )
      })}
    </>
  )
}

export function MesObjectifs({ d, ecrire }: { d: Donnees; ecrire: Ecrire }) {
  const [pese, setPese] = useState<number | null>(null)
  const l = d.profil!.cibles
  return (
    <section className="carte">
      <h2>Mes objectifs</h2>
      {l.length === 0 && <p>Par exemple 80 kg au développé couché, ou 30 minutes de rameur. Trois au maximum.</p>}
      <Barres d={d} lien />
      {l.some((c) => c.quoi === 'poids') && (pese === null
        ? <button type="button" className="secondaire" onClick={() => setPese(d.pesees.at(-1)?.kg ?? 70)}>Noter mon poids</button>
        : (
          <>
            <Nombre nom="Mon poids aujourd’hui" unite="kg aujourd’hui" valeur={pese} pas={0.5} max={POIDS.max} changer={(n) => setPese(Math.max(POIDS.min, n ?? POIDS.min))} />
            <div className="boutons">
              <button type="button" className="principal" onClick={() => { ecrire({ pesees: noterPesee(d.pesees, pese, Date.now()) }, { texte: 'Poids noté.', refaire: { pesees: d.pesees } }); setPese(null) }}>Enregistrer</button>
              <button type="button" onClick={() => setPese(null)}>Annuler</button>
            </div>
          </>
        ))}
      {l.length < CIBLES_MAX ? <a className="secondaire" href="#/moi/objectif">Ajouter un objectif</a> : <p className="note">Trois objectifs à la fois, c’est le maximum. Enlève-en un pour en choisir un autre.</p>}
    </section>
  )
}

const GENRES = { force: 'Force', corps: 'Sans poids', cardio: 'Cardio', poids: 'Poids du corps' } as const
type Genre = keyof typeof GENRES
const genre = (q: But['quoi']): Genre => (q === 'poids' ? 'poids' : /-(min|km)$/.test(q) ? 'cardio' : unite(q) === 'kg' ? 'force' : 'corps')
const ORDRE: But['quoi'][] = ['developpe', 'squat', 'souleve', 'halteres']
const CLES = Object.keys(BUTS) as But['quoi'][]

/** Choisir ou changer un objectif. n : sa place, absente pour un nouveau. */
export function UnObjectif({ d, n, enregistrer }: { d: Donnees; n?: number; enregistrer: (x: Ecriture) => Promise<void> }) {
  const profil = d.profil!, avant: Cible | undefined = n === undefined ? undefined : profil.cibles[n]
  const pris = new Set(profil.cibles.filter((c) => c !== avant).map((c) => c.quoi))
  const libres = (g: Genre) => (g === 'force' ? ORDRE : CLES.filter((q) => genre(q) === g)).filter((q) => !pris.has(q))
  const [g, setG] = useState<Genre>(avant ? genre(avant.quoi) : 'force')
  const [quoi, setQuoi] = useState<But['quoi']>(avant?.quoi ?? libres('force')[0] ?? 'developpe')
  const [texte, setTexte] = useState(avant ? texteNombre(avant.valeur) : '')
  const [poids, setPoids] = useState<number>(d.pesees.at(-1)?.kg ?? 70)
  const [erreur, setErreur] = useState('')
  const a = quoi === 'poids' ? poids : actuel(quoi, d.historique, d.pesees)
  const valeur = Number(texte.trim().replace(',', '.'))
  const genres = (Object.keys(GENRES) as Genre[]).filter((x) => libres(x).length)
  const choisir = (q: But['quoi']) => { setQuoi(q); setErreur('') }
  const poser = async (cibles: Cible[], x: Ecriture = {}) => {
    await enregistrer({ profil: { ...profil, cibles }, ...x }).then(() => aller('moi'), () => {})
  }
  const valider = async (e: FormEvent) => {
    e.preventDefault()
    const non = texte.trim() === '' ? 'Écris ton objectif.' : refusCible(quoi, valeur, a)
    if (non) return setErreur(non)
    // le départ ne bouge pas quand on change seulement la valeur visée
    const c: Cible = { quoi, valeur, depart: avant?.quoi === quoi && avant.depart > 0 ? avant.depart : a }
    const pesees = quoi === 'poids' && poids !== d.pesees.at(-1)?.kg ? { pesees: noterPesee(d.pesees, poids, Date.now()) } : {}
    await poser(avant ? profil.cibles.map((x) => (x === avant ? c : x)) : [...profil.cibles, c], pesees)
  }
  const avis = valeur > 0 && !refusCible(quoi, valeur, a) ? avisCible({ quoi, valeur }, a, d.programme) : []
  return (
    <Page titre={avant ? 'Mon objectif' : 'Nouvel objectif'} retour="moi" nomRetour="Moi">
      <form className="objectif" onSubmit={valider} noValidate>
        <div className="puces deux-puces" role="group" aria-label="Genre d’objectif">
          {genres.map((x) => <button type="button" key={x} aria-pressed={g === x} onClick={() => { setG(x); choisir(libres(x)[0]) }}>{GENRES[x]}</button>)}
        </div>
        {g !== 'poids' && (
          <label>{g === 'cardio' ? 'Cardio' : 'Exercice'}
            <select value={quoi} onChange={(e) => choisir(e.target.value as But['quoi'])}>
              {libres(g).map((q) => <option key={q} value={q}>{BUTS[q].nom}{g === 'cardio' ? `, en ${unite(q)}` : ''}</option>)}
            </select>
          </label>
        )}
        {quoi === 'poids'
          ? <section className="carte correction"><Nombre nom="Mon poids aujourd’hui" unite="kg aujourd’hui" valeur={poids} pas={0.5} max={POIDS.max} changer={(x) => { setPoids(Math.max(POIDS.min, x ?? POIDS.min)); setErreur('') }} /></section>
          : <p className="note">{a > 0 ? `Ton meilleur : ${texteNombre(a)}\u00a0${unite(quoi)}` : 'Pas encore de résultat dans tes séances.'}</p>}
        <label>Mon objectif ({unite(quoi)}{quoi === 'halteres' ? ' par haltère' : ''})
          <input inputMode="decimal" autoComplete="off" enterKeyHint="done" value={texte} onChange={(e) => { setTexte(e.target.value); setErreur('') }} aria-invalid={!!erreur} aria-describedby="err-objectif" />
        </label>
        <p id="err-objectif" role="alert" className="erreur">{erreur}</p>
        {avis.map((x) => <p key={x} className="note">{x}</p>)}
        <button className="principal">Enregistrer</button>
        {avant && <button type="button" className="secondaire danger" onClick={() => void poser(profil.cibles.filter((x) => x !== avant))}>Enlever cet objectif</button>}
      </form>
    </Page>
  )
}
