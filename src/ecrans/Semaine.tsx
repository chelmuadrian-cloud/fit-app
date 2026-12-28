import { useState } from 'react'
import { MUSCLES, possible } from '../donnees/exercices'
import { creerProgramme, LIMITES, minutes, signature } from '../donnees/programme'
import { texteDate } from '../donnees/progres'
import {
  CARDIO_MINUTES, contenu, court, debutJour, enleverCase, etatSemaine, joursDe, JOURS_SEMAINE, mois, nomCardio, nomCase, numeroJour, poserCardio, poserSeance, proposerJours, recuperation, seanceCardio, texteJours,
  type Etat,
} from '../donnees/semaine'
import { aller } from '../navigation'
import { Compteur, Fleche, Page, type Contexte } from './Programme'

const DROITE = 'M9 5l7 7-7 7', PLUS = 'M12 5v14M5 12h14', FAIT = 'M5 13l4.5 4.5L19 7'
const majuscule = (x: string) => x[0].toUpperCase() + x.slice(1)

/** Sept boutons, du lundi au dimanche. */
export function Jours({ nom, choisis, basculer }: { nom: string; choisis: number[]; basculer: (jour: number) => void }) {
  return (
    <div className="jours" role="group" aria-label={nom}>
      {JOURS_SEMAINE.map((j, i) => <button key={j} aria-label={j} aria-pressed={choisis.includes(i)} onClick={() => basculer(i)}>{court(i)}</button>)}
    </div>
  )
}

const DIT: Partial<Record<Etat, string>> = { manque: 'pas faite', saute: 'sautée' }

function MaSemaine({ prog, cat, d }: Contexte) {
  const t = Date.now(), etats = etatSemaine(prog, d.historique, d.sauts, t)
  return (
    <ul className="semaine">
      {JOURS_SEMAINE.map((jour, i) => {
        const l = contenu(prog, i).map((c) => etats.find((x) => x.c.id === c.id)!)
        const fini = l.length > 0 && l.every((x) => x.etat === 'fait')
        return (
          <li key={jour}>
            <a href={`#/programme/jour/${i}`} aria-current={i === numeroJour(t) ? 'date' : undefined} aria-label={`${jour} : ${l.map((x) => nomCase(x.c, prog, cat)).join(', ') || 'rien de prévu'}`}>
              <span className="jour">{court(i)}</span>
              <span>
                {l.length === 0 && <span className="note">Repos</span>}
                {l.map(({ c, etat }) => <span key={c.id} className={'cardio' in c ? 'petit' : 'gras'}>{nomCase(c, prog, cat)}{etat === 'fait' && !fini ? <em className="reussi"> faite</em> : DIT[etat] && <em> {DIT[etat]}</em>}</span>)}
              </span>
              <span className={fini ? 'reussi' : ''}><Fleche d={fini ? FAIT : l.length ? DROITE : PLUS} /></span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

export function Accueil(c: Contexte) {
  const { prog, cat, profil, changer } = c
  const n = prog.seances.length
  const avis = recuperation(prog, cat)
  const cardios = [...new Set(prog.plan.flatMap((x) => ('cardio' in x ? [x.cardio] : [])))]
  const muscles = avis.muscles.map((m) => MUSCLES[m].toLowerCase()).join(', ')
  return (
    <div className="contenu">
      <div className="tete"><h1>Programme</h1><a className="lien" href="#/programme/mois">Voir le mois</a></div>
      {prog.base !== signature(profil) && (
        <section className="carte">
          <p>Ton profil a changé depuis la création de ce programme.</p>
          <div className="boutons">
            <button onClick={() => aller('programme/nouveau')}>Nouveau</button>
            <button onClick={() => changer({ ...prog, base: signature(profil) })}>Garder</button>
          </div>
        </section>
      )}
      <section className="bloc">
        <h2>Ma semaine</h2>
        <p className="note">Touche un jour pour y mettre une séance ou du cardio. Elle se répète chaque semaine.</p>
        <MaSemaine {...c} />
        {!prog.plan.some((x) => 'seance' in x) && prog.seances.some((s) => s.exercices.length) && (
          <button className="secondaire" onClick={() => changer(proposerJours(prog, Date.now()), 'Séances placées.')}>Placer mes séances pour moi</button>
        )}
        {muscles && <p className="note">Deux jours de suite pour : {muscles}. Un jour entre les deux aide à récupérer.</p>}
        {avis.sansRepos && <p className="note">Aucun jour de repos dans ta semaine.</p>}
      </section>
      <section className="bloc">
        <h2>Mes séances</h2>
        <ul className="exercices">
          {prog.seances.map((s) => (
            <li key={s.id}>
              <a href={`#/programme/seance/${s.id}`}>
                <b>{s.nom}</b>
                <span className="note">{s.exercices.length === 0 ? 'Aucun exercice' : `${s.exercices.length} exercice${s.exercices.length > 1 ? 's' : ''}, environ ${minutes(s, cat)}\u00a0min`}</span>
                <span className="note">{majuscule(texteJours(joursDe(prog, { seance: s.id })))}</span>
              </a>
              <Fleche d={DROITE} />
            </li>
          ))}
        </ul>
        {n < LIMITES.seances && <a className={n ? 'secondaire' : 'principal'} href="#/programme/creer">Créer une séance</a>}
      </section>
      <section className="bloc">
        <h2>Mon cardio</h2>
        <ul className="exercices">
          {cardios.map((id) => (
            <li key={id}>
              <a href={`#/programme/cardio/${id}`}>
                <b>{nomCase(prog.plan.find((x) => 'cardio' in x && x.cardio === id)!, prog, cat)}</b>
                <span className="note">{majuscule(texteJours(joursDe(prog, { cardio: id })))}</span>
              </a>
              <Fleche d={DROITE} />
            </li>
          ))}
        </ul>
        <a className="secondaire" href="#/programme/cardio">Ajouter du cardio</a>
      </section>
      <div className="carte lignes simples">
        {n > 0 && <a href="#/programme/reglages"><b>Régler séries et repos</b><Fleche d={DROITE} /></a>}
        <a href="#/programme/nouveau"><b>Nouveau programme</b><Fleche d={DROITE} /></a>
      </div>
    </div>
  )
}

/** Un jour de la semaine type : on touche une séance pour la poser ou l'enlever. */
export function UnJour({ prog, cat, changer, jour }: Contexte & { jour: number }) {
  const l = contenu(prog, jour)
  return (
    <Page titre={majuscule(JOURS_SEMAINE[jour])} retour="programme" nomRetour="Programme">
      <section className="bloc">
        <h2>Séances</h2>
        <ul className="exercices">
          {prog.seances.map((s) => {
            const oui = l.some((c) => 'seance' in c && c.seance === s.id)
            return (
              <li key={s.id}>
                <button role="checkbox" aria-checked={oui} onClick={() => changer(poserSeance(prog, s.id, jour, !oui, Date.now()))}>
                  <b>{s.nom}</b><span className="note">{s.exercices.length ? `${s.exercices.length} exercice${s.exercices.length > 1 ? 's' : ''}, environ ${minutes(s, cat)}\u00a0min` : 'Aucun exercice'}</span>
                </button>
                <Case oui={oui} />
              </li>
            )
          })}
        </ul>
        {prog.seances.length < LIMITES.seances && <a className="secondaire" href={`#/programme/creer/${jour}`}>Créer une séance</a>}
      </section>
      <section className="bloc">
        <h2>Cardio</h2>
        <ul className="exercices">
          {l.map((c) => 'cardio' in c && (
            <li key={c.id}>
              <a href={`#/programme/cardio/${c.cardio}`}><b>{nomCase(c, prog, cat)}</b><span className="note">{majuscule(texteJours(joursDe(prog, { cardio: c.cardio })))}</span></a>
              <button className="croix" aria-label={`Enlever ${nomCase(c, prog, cat)}`} onClick={() => changer(enleverCase(prog, c.id), `Enlevé du ${JOURS_SEMAINE[jour]}.`)}><Fleche d="M6 6l12 12M18 6L6 18" /></button>
            </li>
          ))}
        </ul>
        <a className="secondaire" href={`#/programme/ajout/${jour}`}>Ajouter du cardio</a>
      </section>
      <a className="principal" href="#/programme">C’est bon</a>
    </Page>
  )
}
export const Case = ({ oui }: { oui: boolean }) => <span className={`case ${oui ? 'oui' : ''}`} aria-hidden="true">{oui && <Fleche d={FAIT} />}</span>

const MINUTES_DEPART = 20

/** La liste des machines. Avec un jour, le choix s'y pose tout de suite. */
export function ChoisirCardio({ prog, cat, profil, changer, jour }: Contexte & { jour?: number }) {
  const [tout, setTout] = useState(false)
  const l = [...cat.values()].filter((e) => e.cardio && (tout || possible(e, profil)))
  return (
    <Page titre="Ajouter du cardio" retour={jour === undefined ? 'programme' : `programme/jour/${jour}`}>
      <ul className="exercices">
        {l.map((e) => {
          const pose = joursDe(prog, { cardio: e.id })
          return (
            <li key={e.id}>
              <button onClick={() => {
                if (jour !== undefined && !pose.includes(jour)) {
                  const avant = prog.plan.find((c) => 'cardio' in c && c.cardio === e.id)
                  changer(poserCardio(prog, e.id, avant && 'cardio' in avant ? avant.minutes : MINUTES_DEPART, [...pose, jour], Date.now()))
                }
                aller(`programme/cardio/${e.id}`)
              }}><b>{nomCardio(e.nom)}</b>{pose.length > 0 && <span className="note">{majuscule(texteJours(pose))}</span>}</button>
              <Fleche d={DROITE} />
            </li>
          )
        })}
      </ul>
      {profil.lieu === 'maison' && (
        <>
          <p className="note">Il manque une machine ? Coche-la dans ton matériel.</p>
          <a className="secondaire" href="#/modifier/3">Mon matériel</a>
          <button className="secondaire" onClick={() => setTout(!tout)}>{tout ? 'Voir ma sélection' : 'Voir tout'}</button>
        </>
      )}
    </Page>
  )
}

/** Une machine : une durée, des jours. */
export function UnCardio({ prog, cat, changer, d, demarrer, exercice }: Contexte & { exercice: string }) {
  const e = cat.get(exercice)!
  const pose = prog.plan.find((c) => 'cardio' in c && c.cardio === exercice)
  const [duree, setDuree] = useState(pose && 'cardio' in pose ? pose.minutes : MINUTES_DEPART)
  const jours = joursDe(prog, { cardio: exercice })
  const poser = (l: number[], m = duree) => changer(poserCardio(prog, exercice, m, l, Date.now()))
  return (
    <Page titre={nomCardio(e.nom)} retour="programme" nomRetour="Programme">
      <p>{e.consigne}</p>
      <div className="reglages">
        <Compteur nom="Durée" texte={`${duree}\u00a0min`} valeur={duree} min={CARDIO_MINUTES.min} max={CARDIO_MINUTES.max} pas={CARDIO_MINUTES.pas} changer={(m) => { setDuree(m); if (jours.length) poser(jours, m) }} />
      </div>
      <section className="bloc">
        <h2>Quels jours ?</h2>
        <Jours nom="Jours" choisis={jours} basculer={(j) => poser(jours.includes(j) ? jours.filter((x) => x !== j) : [...jours, j])} />
        <button className="secondaire" onClick={() => poser(jours.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6])}>{jours.length === 7 ? 'Aucun jour' : 'Tous les jours'}</button>
      </section>
      <a className="principal" href="#/programme">C’est bon</a>
      {!d.encours && <button className="secondaire" onClick={() => demarrer(seanceCardio(exercice, duree, cat))}>Commencer maintenant</button>}
    </Page>
  )
}

/** Le mois, pour regarder : ce qui est fait et ce qui est prévu. */
export function LeMois({ prog, cat, d }: Contexte) {
  const t = Date.now(), ce = new Date(t)
  const [ecart, setEcart] = useState(0)
  const [choisi, setChoisi] = useState(debutJour(t))
  const premier = new Date(ce.getFullYear(), ce.getMonth() + ecart, 1)
  const l = mois(prog, d.historique, d.sauts, premier.getFullYear(), premier.getMonth(), t)
  const j = l.find((x) => x.t === choisi)
  const titre = premier.toLocaleDateString('fr-CH', { month: 'long', year: 'numeric' })
  return (
    <Page titre={majuscule(titre)} retour="programme" nomRetour="Programme">
      <div className="boutons">
        <button onClick={() => setEcart(ecart - 1)}>Mois d’avant</button>
        <button onClick={() => setEcart(ecart + 1)}>Mois d’après</button>
      </div>
      <div className="calendrier" role="group" aria-label={titre}>
        {JOURS_SEMAINE.map((x, i) => <span key={x} className="note" aria-hidden="true">{court(i)}</span>)}
        {l.map((x) => (
          <button key={x.t} className={x.dansLeMois ? '' : 'dehors'} aria-pressed={x.t === choisi} aria-current={x.t === debutJour(t) ? 'date' : undefined}
            aria-label={`${texteDate(x.t)}${x.faites.length ? ', fait' : x.prevues.length ? ', prévu' : ''}`} onClick={() => setChoisi(x.t)}>
            {new Date(x.t).getDate()}
            <i className={x.faites.length ? 'fait' : x.prevues.length ? 'prevu' : ''} />
          </button>
        ))}
      </div>
      <p className="note legende"><span><i className="fait" />fait</span><span><i className="prevu" />prévu</span></p>
      {j && (
        <section className="bloc">
          <h2>{majuscule(texteDate(j.t))}</h2>
          <ul className="exercices">
            {j.faites.map((f) => <li key={f.id}><a href={`#/progres/seance/${f.id}`}><b>{f.nom}</b><span className="note">Fait</span></a><Fleche d={DROITE} /></li>)}
            {j.prevues.map((c) => <li key={c.id}><div className="fait"><b>{nomCase(c, prog, cat)}</b><span className="note">Prévu</span></div></li>)}
          </ul>
          {!j.faites.length && !j.prevues.length && <p>Rien ce jour-là.</p>}
        </section>
      )}
    </Page>
  )
}

/** Les deux entrées : l'app propose, ou la personne crée ses séances. */
export function DeuxEntrees({ prog, cat, profil, changer }: Omit<Contexte, 'prog'> & { prog: Contexte['prog'] | null }) {
  const cardio = prog?.plan.filter((c) => 'cardio' in c) ?? []
  return (
    <div className="liste">
      <button className="choix" onClick={() => { changer(creerProgramme(profil, cat, Date.now(), cardio), prog ? 'Nouveau programme créé.' : undefined); aller('programme') }}>
        <b>Propose-moi un programme</b><span>Des séances selon mes réponses, déjà placées sur la semaine. Je change ce que je veux.</span>
      </button>
      <button className="choix" onClick={() => { changer({ base: signature(profil), seances: [], plan: cardio }, prog ? 'Programme vidé.' : undefined); aller('programme/creer') }}>
        <b>Je crée mes séances</b><span>Je choisis mes exercices, puis les jours.</span>
      </button>
    </div>
  )
}
