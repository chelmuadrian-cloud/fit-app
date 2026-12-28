import { useState, type ReactNode } from 'react'
import { MUSCLES, possible } from '../donnees/exercices'
import { creerProgramme, LIMITES, minutes, NOM_PROGRAMME, programmeVide } from '../donnees/programme'
import { texteDate } from '../donnees/progres'
import {
  CARDIO_MINUTES, contenu, court, debutJour, enleverCase, etatSemaine, joursDe, JOURS_SEMAINE, mois, nomCardio, nomCase, numeroJour, poserCardio, poserSeance, proposerJours, recuperation, seanceCardio, texteJours,
  type Etat,
} from '../donnees/semaine'
import { aller } from '../navigation'
import { Compteur, Fleche, Page, type Contexte } from './Programme'

const DROITE = 'M9 5l7 7-7 7', FAIT = 'M5 13l4.5 4.5L19 7'
const majuscule = (x: string) => x[0].toUpperCase() + x.slice(1)

/** Sept boutons, du lundi au dimanche. */
export function Jours({ nom, choisis, basculer }: { nom: string; choisis: number[]; basculer: (jour: number) => void }) {
  return (
    <div className="jours" role="group" aria-label={nom}>
      {JOURS_SEMAINE.map((j, i) => <button key={j} aria-label={j} aria-pressed={choisis.includes(i)} onClick={() => basculer(i)}>{court(i)}</button>)}
    </div>
  )
}

const COEUR = 'M3 12h4l2.5-6 4 12 2.5-6H21'
/** A, B, C… dans l'ordre des séances du programme. */
export const lettre = (p: Contexte['prog'], id: string) => String.fromCharCode(65 + Math.max(0, p.seances.findIndex((s) => s.id === id)))
export const Lettre = ({ children }: { children: ReactNode }) => <span className="lettre" aria-hidden="true">{children}</span>
export const DIT: Record<Etat, string> = { fait: 'fait', saute: 'sauté', manque: 'pas fait', aujourdhui: '', prevu: '', passe: '' }

/**
 * La semaine en sept cases : une lettre par séance, un symbole pour le cardio.
 * suivi : avec les séances faites, pour le programme utilisé. Sinon les cases montrent seulement ce qui est prévu.
 */
export function Bande({ prog, cat, d, suivi, choisi, toucher }: { prog: Contexte['prog']; cat: Contexte['cat']; d: Contexte['d']; suivi: boolean; choisi?: number; toucher: (jour: number) => void }) {
  const t = Date.now(), etats = suivi ? etatSemaine(prog, d.historique, d.sauts, t) : []
  return (
    <div className="bande" role="group" aria-label="Ma semaine">
      {JOURS_SEMAINE.map((jour, i) => {
        const l = contenu(prog, i)
        const e = l.map((c) => etats.find((x) => x.c.id === c.id)?.etat ?? 'prevu')
        const fini = l.length > 0 && e.every((x) => x === 'fait'), manque = e.includes('manque')
        const lettres = l.flatMap((c) => ('seance' in c ? [lettre(prog, c.seance)] : []))
        return (
          <button key={jour} className={fini ? 'fini' : manque ? 'rate' : ''} aria-pressed={choisi === undefined ? undefined : i === choisi} aria-current={suivi && i === numeroJour(t) ? 'date' : undefined}
            aria-label={`${jour} : ${l.map((c, k) => `${nomCase(c, prog, cat)}${DIT[e[k]] && ` ${DIT[e[k]]}`}`).join(', ') || 'repos'}`} onClick={() => toucher(i)}>
            <span>{court(i)}</span>
            {lettres.length > 0 && <b>{lettres.slice(0, 2).join('')}</b>}
            {fini ? <Fleche d={FAIT} /> : l.some((c) => 'cardio' in c) && <Fleche d={COEUR} />}
          </button>
        )
      })}
    </div>
  )
}

/** La liste des programmes. Un seul est utilisé ; les autres attendent sans rien perdre. */
export function Liste({ d, cat, depart }: { d: Contexte['d']; cat: Contexte['cat']; depart: ReactNode }) {
  const l = [...(d.programme ? [d.programme] : []), ...d.autres]
  const detail = (p: Contexte['prog']) => {
    const n = p.seances.length, k = new Set(p.plan.flatMap((c) => ('cardio' in c ? [c.cardio] : []))).size
    const quoi = [n && `${n} séance${n > 1 ? 's' : ''}`, k && 'cardio'].filter(Boolean).join(' et ')
    return !quoi ? 'Vide pour l’instant' : p.plan.length ? quoi : `${quoi}, aucun jour choisi`
  }
  void cat
  return (
    <div className="contenu serre">
      <h1>Programme</h1>
      {depart}
      <section className="bloc">
        <h2>Mes programmes</h2>
        <ul className="exercices">
          {l.map((p) => (
            <li key={p.id}>
              <a href={`#/programme/${p.id}`}><b>{p.nom}</b><span className="note">{detail(p)}</span></a>
              {p.id === d.programme?.id ? <span className="utilise">Utilisé</span> : <Fleche d={DROITE} />}
            </li>
          ))}
        </ul>
      </section>
      {l.length < LIMITES.programmes && <a className="secondaire" href="#/programme/nouveau">Nouveau programme</a>}
    </div>
  )
}

/** Un programme : son nom, ses jours, ses séances, son cardio. Chaque geste est enregistré tout de suite. */
export function UnProgramme(c: Contexte) {
  const { prog, cat, d, racine, changer, utiliser, enregistre } = c
  const [nom, setNom] = useState(prog.nom)
  const utilise = d.programme?.id === prog.id
  const cardios = [...new Set(prog.plan.flatMap((x) => ('cardio' in x ? [x.cardio] : [])))]
  const avis = recuperation(prog, cat)
  const placees = prog.plan.some((x) => 'seance' in x), pleines = prog.seances.some((s) => s.exercices.length)
  const garderNom = () => {
    const x = nom.trim().slice(0, 40)
    if (!x) return setNom(prog.nom)
    if (x !== prog.nom) changer({ ...prog, nom: x })
  }
  return (
    <div className="contenu page serre un-programme">
      <div className="tete">
        <a className="retour" href="#/programme"><Fleche d="M15 5l-7 7 7 7" />Programmes</a>
        <span className={enregistre ? 'enregistre' : 'erreur'} role="status">{enregistre ? <><Fleche d={FAIT} />Enregistré</> : 'Pas enregistré'}</span>
      </div>
      <label className="nom">
        <input aria-label="Nom du programme" value={nom} maxLength={40} autoComplete="off" enterKeyHint="done" onChange={(e) => setNom(e.target.value)} onBlur={garderNom} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <button className="bascule" role="switch" aria-checked={utilise} onClick={() => utiliser(prog.id, !utilise)}>
        <span><b>Utiliser ce programme</b><small>{utilise ? 'Ma salle montre cette semaine.' : 'Les autres restent de côté.'}</small></span><i aria-hidden="true" />
      </button>
      <section className="bloc">
        <div className="tete"><h2>Ma semaine</h2><span className="note">Touche un jour</span></div>
        <Bande prog={prog} cat={cat} d={d} suivi={utilise} toucher={(i) => aller(`${racine}/jour/${i}`)} />
        {pleines && !placees && <button className="secondaire" onClick={() => changer(proposerJours(prog, Date.now()), 'Séances placées.')}>Placer mes séances pour moi</button>}
        {avis.muscles.length > 0 && <p className="note">Deux jours de suite pour : {avis.muscles.map((m) => MUSCLES[m].toLowerCase()).join(', ')}. Un jour entre les deux aide à récupérer.</p>}
        {avis.sansRepos && <p className="note">Aucun jour de repos dans la semaine.</p>}
      </section>
      <ul className="exercices rangs">
        {prog.seances.map((s) => (
          <li key={s.id}>
            <Lettre>{lettre(prog, s.id)}</Lettre>
            <a href={`#/${racine}/seance/${s.id}`}><b>{s.nom}</b><span className="note">{s.exercices.length ? `${minutes(s, cat)}\u00a0min, ${texteJours(joursDe(prog, { seance: s.id }))}` : 'Aucun exercice'}</span></a>
            <Fleche d={DROITE} />
          </li>
        ))}
        {cardios.map((id) => (
          <li key={id}>
            <Lettre><Fleche d={COEUR} /></Lettre>
            <a href={`#/${racine}/cardio/${id}`}><b>{nomCase(prog.plan.find((x) => 'cardio' in x && x.cardio === id)!, prog, cat)}</b><span className="note">{majuscule(texteJours(joursDe(prog, { cardio: id })))}</span></a>
            <Fleche d={DROITE} />
          </li>
        ))}
      </ul>
      <div className="deux">
        {prog.seances.length < LIMITES.seances && <a className="secondaire" href={`#/${racine}/creer`}>+ Séance</a>}
        <a className="secondaire" href={`#/${racine}/cardio`}>+ Cardio</a>
      </div>
      <div className="deux">
        <a className="secondaire" href={`#/${racine}/plus`}>Plus…</a>
        <a className="principal" href="#/programme">Terminé</a>
      </div>
    </div>
  )
}

/** Ce qu'on fait rarement : tout régler d'un coup, voir le mois, copier, supprimer. */
export function Plus({ prog, d, racine, dupliquer, supprimer }: Contexte) {
  const plein = d.autres.length + (d.programme ? 1 : 0) >= LIMITES.programmes
  return (
    <Page titre="Plus" retour={racine} nomRetour={prog.nom}>
      <div className="carte lignes simples">
        {prog.seances.length > 0 && <a href={`#/${racine}/reglages`}><b>Régler séries et repos partout</b><Fleche d={DROITE} /></a>}
        <a href={`#/${racine}/mois`}><b>Voir le mois</b><Fleche d={DROITE} /></a>
      </div>
      {!plein && <button className="secondaire" onClick={() => dupliquer(prog)}>Copier ce programme</button>}
      <button className="secondaire danger" onClick={() => supprimer(prog)}>Supprimer ce programme</button>
      <p className="note">Tes séances déjà faites restent dans Progrès.</p>
    </Page>
  )
}

/** Un jour de la semaine type : on touche une séance pour la poser ou l'enlever. */
export function UnJour({ prog, cat, changer, racine, jour }: Contexte & { jour: number }) {
  const l = contenu(prog, jour)
  return (
    <Page titre={majuscule(JOURS_SEMAINE[jour])} retour={racine} nomRetour={prog.nom}>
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
        {prog.seances.length < LIMITES.seances && <a className="secondaire" href={`#/${racine}/creer/${jour}`}>Créer une séance</a>}
      </section>
      <section className="bloc">
        <h2>Cardio</h2>
        <ul className="exercices">
          {l.map((c) => 'cardio' in c && (
            <li key={c.id}>
              <a href={`#/${racine}/cardio/${c.cardio}`}><b>{nomCase(c, prog, cat)}</b><span className="note">{majuscule(texteJours(joursDe(prog, { cardio: c.cardio })))}</span></a>
              <button className="croix" aria-label={`Enlever ${nomCase(c, prog, cat)}`} onClick={() => changer(enleverCase(prog, c.id), `Enlevé du ${JOURS_SEMAINE[jour]}.`)}><Fleche d="M6 6l12 12M18 6L6 18" /></button>
            </li>
          ))}
        </ul>
        <a className="secondaire" href={`#/${racine}/ajout/${jour}`}>Ajouter du cardio</a>
      </section>
      <a className="principal" href={`#/${racine}`}>C’est bon</a>
    </Page>
  )
}
export const Case = ({ oui }: { oui: boolean }) => <span className={`case ${oui ? 'oui' : ''}`} aria-hidden="true">{oui && <Fleche d={FAIT} />}</span>

const MINUTES_DEPART = 20

/** La liste des machines. Avec un jour, le choix s'y pose tout de suite. */
export function ChoisirCardio({ prog, cat, profil, changer, racine, jour }: Contexte & { jour?: number }) {
  const [tout, setTout] = useState(false)
  const l = [...cat.values()].filter((e) => e.cardio && (tout || possible(e, profil)))
  return (
    <Page titre="Ajouter du cardio" retour={jour === undefined ? racine : `${racine}/jour/${jour}`}>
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
                aller(`${racine}/cardio/${e.id}`)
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
export function UnCardio({ prog, cat, changer, racine, d, demarrer, exercice }: Contexte & { exercice: string }) {
  const e = cat.get(exercice)!
  const pose = prog.plan.find((c) => 'cardio' in c && c.cardio === exercice)
  const [duree, setDuree] = useState(pose && 'cardio' in pose ? pose.minutes : MINUTES_DEPART)
  const jours = joursDe(prog, { cardio: exercice })
  const poser = (l: number[], m = duree) => changer(poserCardio(prog, exercice, m, l, Date.now()))
  return (
    <Page titre={nomCardio(e.nom)} retour={racine} nomRetour={prog.nom}>
      <p>{e.consigne}</p>
      <div className="reglages">
        <Compteur nom="Durée" texte={`${duree}\u00a0min`} valeur={duree} min={CARDIO_MINUTES.min} max={CARDIO_MINUTES.max} pas={CARDIO_MINUTES.pas} changer={(m) => { setDuree(m); if (jours.length) poser(jours, m) }} />
      </div>
      <section className="bloc">
        <h2>Quels jours ?</h2>
        <Jours nom="Jours" choisis={jours} basculer={(j) => poser(jours.includes(j) ? jours.filter((x) => x !== j) : [...jours, j])} />
        <button className="secondaire" onClick={() => poser(jours.length === 7 ? [] : [0, 1, 2, 3, 4, 5, 6])}>{jours.length === 7 ? 'Aucun jour' : 'Tous les jours'}</button>
      </section>
      <a className="principal" href={`#/${racine}`}>C’est bon</a>
      {!d.encours && <button className="secondaire" onClick={() => demarrer(seanceCardio(exercice, duree, cat))}>Commencer maintenant</button>}
    </Page>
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
  const titre = premier.toLocaleDateString('fr-CH', { month: 'long', year: 'numeric' })
  return (
    <Page titre={majuscule(titre)} retour={racine} nomRetour={prog.nom}>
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

/** Un nom, puis deux entrées : l'app propose, ou la personne crée ses séances. */
export function DeuxEntrees({ d, cat, profil, ajouter }: Pick<Contexte, 'd' | 'cat' | 'profil' | 'ajouter'>) {
  const n = d.autres.length + (d.programme ? 1 : 0)
  const propose = n ? `Programme ${n + 1}` : NOM_PROGRAMME
  const [nom, setNom] = useState(propose)
  const choisi = nom.trim().slice(0, 40) || propose
  return (
    <>
      <label>Nom du programme<input value={nom} maxLength={40} autoComplete="off" enterKeyHint="done" onChange={(e) => setNom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <div className="liste">
        <button className="choix" onClick={() => ajouter({ ...creerProgramme(profil, cat), nom: choisi })}>
          <b>Propose-moi un programme</b><span>Des séances selon mes réponses, déjà placées sur la semaine. Je change ce que je veux.</span>
        </button>
        <button className="choix" onClick={() => ajouter(programmeVide(choisi, profil))}>
          <b>Je crée mes séances</b><span>Je pars d’un programme vide : mes exercices, puis mes jours.</span>
        </button>
      </div>
    </>
  )
}
