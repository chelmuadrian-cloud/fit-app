import { useState, type ReactNode } from 'react'
import { possible } from '../donnees/exercices'
import { minutes } from '../donnees/programme'
import { texteDate } from '../donnees/progres'
import {
  CARDIO_MINUTES, contenu, court, debutJour, etatSemaine, joursDe, JOURS_SEMAINE, mois, nomCardio, nomCase, numeroJour, poserCardio, poserSeance, seanceCardio, texteJours, type Etat,
} from '../donnees/semaine'
import { remplacerPar, retour } from '../navigation'
import { Case, Compteur, Ecran, Feuille, Icone, Ligne, Rond } from './Cadre'
import { Dessin } from './Dessin'
import type { Contexte } from './Programme'

export const majuscule = (x: string) => x[0].toUpperCase() + x.slice(1)

/** Sept boutons, du lundi au dimanche. */
export function Jours({ nom, choisis, basculer }: { nom: string; choisis: number[]; basculer: (jour: number) => void }) {
  return (
    <div className="jours" role="group" aria-label={nom}>
      {JOURS_SEMAINE.map((j, i) => <button key={j} aria-label={j} aria-pressed={choisis.includes(i)} onClick={() => basculer(i)}>{court(i)}</button>)}
    </div>
  )
}

/** A, B, C… dans l'ordre des séances du programme. */
export const lettre = (p: Contexte['prog'], id: string) => String.fromCharCode(65 + Math.max(0, p.seances.findIndex((s) => s.id === id)))
export const DIT: Record<Etat, string> = { fait: 'fait', saute: 'sauté', manque: 'pas fait', aujourdhui: '', prevu: '', passe: '' }

/**
 * La semaine en sept cases : une lettre par séance, un symbole pour le cardio.
 * suivi : avec les séances faites, pour le programme suivi. Sinon les cases montrent seulement ce qui est prévu.
 */
export function Bande({ prog, cat, d, suivi, choisi, toucher }: Pick<Contexte, 'prog' | 'cat' | 'd'> & { suivi: boolean; choisi?: number; toucher: (jour: number) => void }) {
  const t = Date.now(), etats = suivi ? etatSemaine(prog, d.historique, d.sauts, t) : []
  return (
    <div className="bande" role="group" aria-label="Ma semaine">
      {JOURS_SEMAINE.map((jour, i) => {
        const l = contenu(prog, i)
        const e = l.map((c) => etats.find((x) => x.c.id === c.id)?.etat ?? 'prevu')
        const fini = l.length > 0 && e.every((x) => x === 'fait'), manque = e.includes('manque')
        const lettres = l.flatMap((c) => ('seance' in c ? [lettre(prog, c.seance)] : []))
        return (
          <button key={jour} className={`${fini ? 'fini' : manque ? 'rate' : ''} ${l.length ? '' : 'libre'}`} aria-pressed={choisi === undefined ? undefined : i === choisi} aria-current={suivi && i === numeroJour(t) ? 'date' : undefined}
            aria-label={`${jour} : ${l.map((c, k) => `${nomCase(c, prog, cat)}${DIT[e[k]] && ` ${DIT[e[k]]}`}`).join(', ') || 'repos'}`} onClick={() => toucher(i)}>
            <span>{court(i)}</span>
            {lettres.length > 0 && <b>{lettres.slice(0, 2).join('')}</b>}
            {fini ? <Icone n="fait" /> : l.some((c) => 'cardio' in c) && <Icone n="coeur" />}
          </button>
        )
      })}
    </div>
  )
}

/** Un jour de la semaine : on coche ce qu'on y fait. */
export function CeJour({ prog, cat, changer, racine, jour }: Contexte & { jour: number }) {
  const l = contenu(prog, jour)
  const cardios = [...new Set(prog.plan.flatMap((x) => ('cardio' in x ? [x.cardio] : [])))]
  const ligne = (cle: string, nom: string, note: string, oui: boolean, basculer: () => void, tete: ReactNode) => (
    <li key={cle}><button className="ligne" role="checkbox" aria-checked={oui} onClick={basculer}>{tete}<span className="deux-lignes"><b>{nom}</b>{note && <small>{note}</small>}</span><Case oui={oui} /></button></li>
  )
  return (
    <Feuille titre={majuscule(JOURS_SEMAINE[jour])} fermer={racine}>
      <ul className="liste a-bouton">
        {prog.seances.map((s) => {
          const oui = l.some((c) => 'seance' in c && c.seance === s.id)
          return ligne(s.id, s.nom, s.exercices.length ? `${minutes(s, cat)}\u00a0min` : 'Vide', oui, () => changer(poserSeance(prog, s.id, jour, !oui, Date.now())), <span className="badge" aria-hidden="true">{lettre(prog, s.id)}</span>)
        })}
        {cardios.map((x) => {
          const jours = joursDe(prog, { cardio: x }), oui = jours.includes(jour)
          const c = prog.plan.find((y) => 'cardio' in y && y.cardio === x)!
          return ligne(x, nomCase(c, prog, cat), '', oui, () => changer(poserCardio(prog, x, 'cardio' in c ? c.minutes : MINUTES_DEPART, oui ? jours.filter((y) => y !== jour) : [...jours, jour], Date.now())), <Dessin id={x} taille="petit" />)
        })}
        <Ligne nom={cardios.length ? 'Autre cardio' : 'Cardio'} onClick={() => remplacerPar(`${racine}/ajout/${jour}`)} />
      </ul>
    </Feuille>
  )
}

const MINUTES_DEPART = 20

/** Les machines. Avec un jour, le choix s'y pose tout de suite. */
export function ChoisirCardio({ prog, cat, profil, changer, racine, jour }: Contexte & { jour?: number }) {
  const [tout, setTout] = useState(false)
  const l = [...cat.values()].filter((e) => e.cardio && (tout || possible(e, profil)))
  return (
    <Feuille titre="Cardio" fermer={racine} bouton="Fermer">
      <ul className="liste">
        {l.map((e) => {
          const pose = joursDe(prog, { cardio: e.id })
          return <Ligne key={e.id} tete={<Dessin id={e.id} />} nom={nomCardio(e.nom)} valeur={pose.length ? texteJours(pose) : undefined} onClick={() => {
            if (jour !== undefined && !pose.includes(jour)) {
              const avant = prog.plan.find((c) => 'cardio' in c && c.cardio === e.id)
              changer(poserCardio(prog, e.id, avant && 'cardio' in avant ? avant.minutes : MINUTES_DEPART, [...pose, jour], Date.now()))
            }
            remplacerPar(`${racine}/cardio/${e.id}`)
          }} />
        })}
        {profil.lieu === 'maison' && !tout && <Ligne nom="Toutes les machines" onClick={() => setTout(true)} />}
      </ul>
    </Feuille>
  )
}

/** Une machine : une durée, des jours. */
export function UnCardio({ prog, cat, d, changer, demarrer, racine, exercice }: Contexte & { exercice: string }) {
  const e = cat.get(exercice)!
  const pose = prog.plan.find((c) => 'cardio' in c && c.cardio === exercice)
  const [duree, setDuree] = useState(pose && 'cardio' in pose ? pose.minutes : MINUTES_DEPART)
  const jours = joursDe(prog, { cardio: exercice })
  const poser = (l: number[], m = duree, texte?: string) => changer(poserCardio(prog, exercice, m, l, Date.now()), texte)
  return (
    <Feuille titre={nomCardio(e.nom)} fermer={racine} pied={!d.encours && <button className="principal" onClick={() => demarrer(seanceCardio(exercice, duree, cat))}><Icone n="jouer" />Commencer</button>}>
      <div className="groupe">
        <Compteur nom="Durée" texte={`${duree}\u00a0min`} valeur={duree} min={CARDIO_MINUTES.min} max={CARDIO_MINUTES.max} pas={CARDIO_MINUTES.pas} changer={(m) => { setDuree(m); if (jours.length) poser(jours, m) }} />
      </div>
      <Jours nom="Jours" choisis={jours} basculer={(j) => poser(jours.includes(j) ? jours.filter((x) => x !== j) : [...jours, j])} />
      <div className="deux">
        <button className="secondaire" aria-pressed={jours.length === 7} onClick={() => poser([0, 1, 2, 3, 4, 5, 6])}>Tous les jours</button>
        <button className="secondaire danger" disabled={!jours.length} onClick={() => { poser([], duree, `${nomCardio(e.nom)} enlevé.`); retour(racine) }}><Icone n="poubelle" />Enlever</button>
      </div>
    </Feuille>
  )
}

/** Le mois, pour regarder : ce qui est fait et ce qui est prévu. */
export function LeMois({ prog, cat, d, racine }: Contexte) {
  const t = Date.now(), ce = new Date(t)
  const [ecart, setEcart] = useState(0)
  const [choisi, setChoisi] = useState(debutJour(t))
  const premier = new Date(ce.getFullYear(), ce.getMonth() + ecart, 1)
  const l = mois(prog, d.historique, d.sauts, premier.getFullYear(), premier.getMonth(), t)
  const j = l.find((x) => x.t === choisi)
  const titre = majuscule(premier.toLocaleDateString('fr-CH', { month: 'long', year: 'numeric' }))
  return (
    <Ecran titre="Mois" retour={racine}>
      <div className="mois-nav"><Rond n="retour" nom="Mois d’avant" onClick={() => setEcart(ecart - 1)} /><h2 aria-live="polite">{titre}</h2><Rond n="droite" nom="Mois d’après" onClick={() => setEcart(ecart + 1)} /></div>
      <div className="calendrier" role="group" aria-label={titre}>
        {JOURS_SEMAINE.map((x, i) => <span key={x} aria-hidden="true">{court(i)}</span>)}
        {l.map((x) => (
          <button key={x.t} className={x.dansLeMois ? '' : 'dehors'} aria-pressed={x.t === choisi} aria-current={x.t === debutJour(t) ? 'date' : undefined}
            aria-label={`${texteDate(x.t)}${x.faites.length ? ', fait' : x.prevues.length ? ', prévu' : ''}`} onClick={() => setChoisi(x.t)}>
            {new Date(x.t).getDate()}
            <i className={x.faites.length ? 'fait' : x.prevues.length ? 'prevu' : ''} />
          </button>
        ))}
      </div>
      <p className="legende"><span><i className="fait" />fait</span><span><i className="prevu" />prévu</span></p>
      {j && (j.faites.length > 0 || j.prevues.length > 0) && (
        <ul className="liste">
          {j.faites.map((f) => <Ligne key={f.id} nom={f.nom} valeur="Fait" vers={`progres/seance/${f.id}`} />)}
          {j.prevues.map((c) => <li key={c.id}><span className="ligne"><span>{nomCase(c, prog, cat)}</span><em>Prévu</em></span></li>)}
        </ul>
      )}
    </Ecran>
  )
}
