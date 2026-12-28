import { useState, type ReactNode } from 'react'
import type { Donnees } from '../donnees/base'
import { conseiller } from '../donnees/coach'
import { catalogue, MUSCLES, possible, texteMaterielExercice, type Catalogue, type Exercice, type Muscle, type Perso } from '../donnees/exercices'
import { MATERIEL, type Profil } from '../donnees/profil'
import {
  changerLigne, changerSeance, deplacer, enleverLigne, enleverSeance, equivalents, LIMITES, minutes, musclesOublies, nouvelId, nouvelleLigne,
  REGLAGES, texteLigne, texteQuantite, texteRepos, toutRegler, type Ligne, type Programme as Prog, type Seance,
} from '../donnees/programme'
import { joursDe, poserSeance } from '../donnees/semaine'
import { aller, remplacerPar } from '../navigation'
import { Case, ChoisirCardio, DeuxEntrees, Jours, LeMois, Liste, Plus, UnCardio, UnJour, UnProgramme } from './Semaine'

type Props = {
  d: Donnees
  page: string[]
  /** annulable : le message affiché avec le bouton « Annuler ». */
  changer: (p: Prog, annulable?: string) => void
  ajouter: (p: Prog) => void
  utiliser: (id: string, oui: boolean) => void
  dupliquer: (p: Prog) => void
  supprimer: (p: Prog) => void
  /** Faux quand le dernier enregistrement n'a pas marché. */
  enregistre: boolean
  changerPerso: (l: Perso[]) => Promise<void>
  mode: ReactNode
  depart: ReactNode
  demarrer: (s: Seance) => void
}
/** racine : l'adresse du programme ouvert. */
export type Contexte = Props & { profil: Profil; prog: Prog; cat: Catalogue; racine: string }

export function Programme(props: Props) {
  const { d } = props
  if (!d.profil) {
    return (
      <div className="contenu">
        <h1>Programme</h1>
        <p className="intro">Réponds à 5 questions, puis crée ton programme ou laisse l’app t’en proposer un.</p>
        <a className="principal" href="#/questions/1">Commencer</a>
      </div>
    )
  }
  const cat = catalogue(d.perso)
  const [ou, nom, a, b] = props.page
  const tous = [...(d.programme ? [d.programme] : []), ...d.autres]
  if (!tous.length) {
    return (
      <div className="contenu">
        <h1>Programme</h1>
        <p className="intro">Ton profil est prêt. Comment veux-tu commencer ?</p>
        <DeuxEntrees {...props} profil={d.profil} cat={cat} />
      </div>
    )
  }
  if (ou === 'nouveau' && tous.length < LIMITES.programmes) {
    return (
      <Page titre="Nouveau programme" retour="programme" nomRetour="Mes programmes">
        <p className="intro">Tes autres programmes ne changent pas.</p>
        <DeuxEntrees {...props} profil={d.profil} cat={cat} />
      </Page>
    )
  }
  const prog = tous.find((p) => p.id === ou)
  if (!prog) return <Liste d={d} cat={cat} depart={props.depart} />
  const c: Contexte = { ...props, profil: d.profil, prog, cat, racine: `programme/${prog.id}` }
  const seance = prog.seances.find((s) => s.id === a)
  const ligne = seance?.exercices.find((l) => l.id === b)
  const jour = /^[0-6]$/.test(a ?? '') ? Number(a) : undefined
  if (nom === 'jour' && jour !== undefined) return <UnJour key={a} {...c} jour={jour} />
  if (nom === 'cardio' && a && cat.get(a)?.cardio) return <UnCardio key={a} {...c} exercice={a} />
  if (nom === 'cardio' || nom === 'ajout') return <ChoisirCardio {...c} jour={jour} />
  if (nom === 'mois') return <LeMois {...c} />
  if (nom === 'plus') return <Plus {...c} />
  if (nom === 'creer' && prog.seances.length < LIMITES.seances) return <Cocher {...c} jour={jour} />
  if (nom === 'reglages') return <ToutRegler {...c} />
  if (nom === 'seance' && seance) return <UneSeance key={seance.id} {...c} seance={seance} />
  if (nom === 'ligne' && seance && ligne) return <UneLigne {...c} seance={seance} ligne={ligne} />
  if (nom === 'ajouter' && seance) return <Cocher {...c} seance={seance} />
  if (nom === 'remplacer' && seance && ligne) return <Choisir {...c} seance={seance} ligne={ligne} />
  return <UnProgramme key={prog.id} {...c} />
}

const minuscule = (l: string[]) => l.map((x) => x.toLowerCase()).join(', ')
export const Fleche = ({ d }: { d: string }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>
const DROITE = 'M9 5l7 7-7 7', HAUT = 'M5 15l7-7 7 7', BAS = 'M5 9l7 7 7-7'

export function Page({ titre, retour, children, nomRetour = 'Retour' }: { titre: ReactNode; retour: string; children: ReactNode; nomRetour?: string }) {
  return (
    <div className="contenu page">
      <a className="retour" href={`#/${retour}`}><Fleche d="M15 5l-7 7 7 7" />{nomRetour}</a>
      {typeof titre === 'string' ? <h1>{titre}</h1> : titre}
      {children}
    </div>
  )
}

function Ordre({ actif, basculer }: { actif: boolean; basculer: () => void }) {
  return <button className="lien" aria-pressed={actif} onClick={basculer}>{actif ? 'Terminé' : 'Réordonner'}</button>
}

function Deplacer({ i, n, nom, bouger }: { i: number; n: number; nom: string; bouger: (vers: number) => void }) {
  return (
    <span className="deplacer">
      <button aria-label={`Monter ${nom}`} disabled={i === 0} onClick={() => bouger(i - 1)}><Fleche d={HAUT} /></button>
      <button aria-label={`Descendre ${nom}`} disabled={i === n - 1} onClick={() => bouger(i + 1)}><Fleche d={BAS} /></button>
    </span>
  )
}

function UneSeance({ racine, prog, cat, profil, seance: s, changer, d, demarrer, mode }: Contexte & { seance: Seance }) {
  const [nom, setNom] = useState(s.nom)
  const [range, setRange] = useState(false)
  const n = s.exercices.length
  const jours = joursDe(prog, { seance: s.id })
  const oublies = musclesOublies(prog, cat, profil)
  const garderNom = () => {
    const x = nom.trim().slice(0, 40)
    if (!x) return setNom(s.nom)
    if (x !== s.nom) changer(changerSeance(prog, s.id, (y) => ({ ...y, nom: x })))
  }
  return (
    <Page retour={racine} nomRetour={prog.nom} titre={
      <label className="nom"><span className="note">Nom de la séance</span>
        <input value={nom} maxLength={40} autoComplete="off" enterKeyHint="done" onChange={(e) => setNom(e.target.value)} onBlur={garderNom} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
    }>
      {n > 0 && (
        <div className="tete">
          <p className="note">Environ {minutes(s, cat)} min, échauffement compris</p>
          {n > 1 && <Ordre actif={range} basculer={() => setRange(!range)} />}
        </div>
      )}
      {n === 0 ? <p className="intro">Ajoute un premier exercice.</p> : <p className="note">Touche un exercice pour régler ses séries, ses répétitions et son repos.</p>}
      <ul className="exercices">
        {s.exercices.map((l, i) => {
          const e = cat.get(l.exercice)!
          return (
            <li key={l.id}>
              <a href={`#/${racine}/ligne/${s.id}/${l.id}`}><b>{e.nom}</b><span className="note">{texteLigne(l, e)}</span></a>
              {range ? <Deplacer i={i} n={n} nom={e.nom} bouger={(v) => changer(changerSeance(prog, s.id, (y) => ({ ...y, exercices: deplacer(y.exercices, i, v) })))} /> : <Fleche d={DROITE} />}
            </li>
          )
        })}
      </ul>
      {n < LIMITES.exercices && <button className={n > 0 ? 'secondaire' : 'principal'} onClick={() => aller(`${racine}/ajouter/${s.id}`)}>Ajouter des exercices</button>}
      {n > 0 && oublies.length > 0 && <p className="note">Aucune de tes séances ne travaille : {minuscule(oublies.map((m) => MUSCLES[m]))}.</p>}
      <section className="bloc">
        <h2>Quels jours ?</h2>
        <Jours nom="Jours de la séance" choisis={jours} basculer={(j) => changer(poserSeance(prog, s.id, j, !jours.includes(j), Date.now()))} />
        <p className="note">Elle revient chaque semaine, les jours choisis.</p>
      </section>
      {n > 0 && !d.encours && <section className="depart">{mode}<button className="principal" onClick={() => demarrer(s)}>Commencer cette séance</button></section>}
      <button className="secondaire" onClick={() => {
        changer(enleverSeance(prog, s.id), `« ${s.nom} » supprimée.`)
        aller(racine)
      }}>Supprimer la séance</button>
    </Page>
  )
}

export function Compteur({ nom, detail, texte, valeur, min, max, pas, changer }: { nom: string; detail?: string; texte: string; valeur: number; min: number; max: number; pas: number; changer: (n: number) => void }) {
  const complet = detail ? `${nom}, ${detail}` : nom
  const borne = (x: number) => Math.max(min, Math.min(max, x))
  return (
    <div className="compteur" role="group" aria-label={complet}>
      <span>{nom}{detail && <small>{detail}</small>}</span>
      <button aria-label={`${complet} : moins`} disabled={valeur <= min} onClick={() => changer(borne(valeur - pas))}>−</button>
      <output aria-live="polite">{texte}</output>
      <button aria-label={`${complet} : plus`} disabled={valeur >= max} onClick={() => changer(borne(valeur + pas))}>+</button>
    </div>
  )
}

type Valeurs = Pick<Ligne, 'series' | 'min' | 'max' | 'repos'>
function Reglages({ v, e, changer }: { v: Valeurs; e?: Exercice; changer: (x: Partial<Valeurs>) => void }) {
  const u = e?.unite ?? 'rep'
  const lim = LIMITES.quantite[u]
  const pas = u === 'rep' ? 1 : u === 's' ? (v.max >= 120 ? 30 : 5) : v.max >= 200 ? 50 : 5
  const mot = u === 'rep' ? 'Répétitions' : u === 's' ? 'Durée' : 'Distance'
  const t = (x: number) => texteQuantite(x, x, u)
  return (
    <div className="reglages">
      <Compteur nom="Séries" texte={String(v.series)} valeur={v.series} min={1} max={LIMITES.series} pas={1} changer={(series) => changer({ series })} />
      <Compteur nom={mot} detail="minimum" texte={t(v.min)} valeur={v.min} min={u === 'rep' ? 1 : 5} max={lim} pas={pas} changer={(min) => changer({ min, max: Math.max(min, v.max) })} />
      <Compteur nom={mot} detail="maximum" texte={t(v.max)} valeur={v.max} min={u === 'rep' ? 1 : 5} max={lim} pas={pas} changer={(max) => changer({ max, min: Math.min(max, v.min) })} />
      <Compteur nom="Repos" texte={texteRepos(v.repos)} valeur={v.repos} min={0} max={LIMITES.repos} pas={15} changer={(repos) => changer({ repos })} />
    </div>
  )
}

function UneLigne({ racine, prog, cat, seance: s, ligne: l, changer, d, profil }: Contexte & { seance: Seance; ligne: Ligne }) {
  const e = cat.get(l.exercice)!
  const conseil = conseiller(l, e, d.historique, Date.now(), cat, profil)
  return (
    <Page titre={e.nom} retour={`${racine}/seance/${s.id}`} nomRetour={s.nom}>
      <div className="fiche">
        {e.consigne && <p>{e.consigne}</p>}
        <p className="note">
          {e.muscles.length > 0 && `Travaille : ${minuscule(e.muscles.map((m) => MUSCLES[m]))}. `}
          {e.aide.length > 0 && `Aide : ${minuscule(e.aide.map((m) => MUSCLES[m]))}.`}
        </p>
      </div>
      {conseil && <section className="carte"><h2>La prochaine fois</h2><p>{conseil.texte}</p></section>}
      <Reglages v={l} e={e} changer={(x) => changer(changerLigne(prog, s.id, l.id, x))} />
      <div className="boutons">
        <button onClick={() => aller(`${racine}/remplacer/${s.id}/${l.id}`)}>Remplacer</button>
        <button onClick={() => {
          changer(enleverLigne(prog, s.id, l.id), `${e.nom} enlevé.`)
          aller(`${racine}/seance/${s.id}`)
        }}>Enlever</button>
      </div>
    </Page>
  )
}

const sansAccent = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

function Filtre({ cherche, setCherche, muscle, setMuscle }: { cherche: string; setCherche: (x: string) => void; muscle: Groupe; setMuscle: (m: Groupe) => void }) {
  return (
    <>
      <input type="search" placeholder="Chercher" aria-label="Chercher un exercice" value={cherche} onChange={(e) => setCherche(e.target.value)} />
      <div className="puces" role="group" aria-label="Muscle">
        <button aria-pressed={!muscle} onClick={() => setMuscle(null)}>Tous</button>
        {(Object.keys(MUSCLES) as Muscle[]).map((m) => <button key={m} aria-pressed={muscle === m} onClick={() => setMuscle(m)}>{MUSCLES[m]}</button>)}
        <button aria-pressed={muscle === 'cardio'} onClick={() => setMuscle('cardio')}>Cardio</button>
      </div>
    </>
  )
}
type Groupe = Muscle | 'cardio' | null
const correspond = (e: Exercice, muscle: Groupe, mots: string) =>
  (!muscle || (muscle === 'cardio' ? e.role === 'cardio' || e.role === 'atelier' : e.muscles.includes(muscle))) && (!mots || sansAccent(e.nom).includes(mots))
const detail = (e: Exercice) => [minuscule(e.muscles.map((m) => MUSCLES[m])) || 'Cardio', texteMaterielExercice(e)].filter(Boolean).join(' · ')

/** Créer une séance, ou en compléter une : on coche tout ce qu'on veut, puis on règle. */
function Cocher(c: Contexte & { seance?: Seance; jour?: number }) {
  const { racine, prog, cat, profil, seance: s, jour, changer, d, changerPerso } = c
  const [nom, setNom] = useState(`Séance ${prog.seances.length + 1}`)
  const [coches, setCoches] = useState<string[]>([])
  const [muscle, setMuscle] = useState<Groupe>(null)
  const [cherche, setCherche] = useState('')
  const [tout, setTout] = useState(false)
  const [creer, setCreer] = useState(false)
  if (creer) return <Creer muscle={muscle && muscle !== 'cardio' ? muscle : undefined} annuler={() => setCreer(false)} valider={async (p) => {
    await changerPerso([...d.perso, p])
    setCoches([...coches, p.id])
    setMuscle(null)
    setCherche('')
    setCreer(false)
  }} />
  const mots = sansAccent(cherche.trim())
  const deja = new Set(s?.exercices.map((l) => l.exercice))
  const reste = LIMITES.exercices - (s?.exercices.length ?? 0)
  const liste = [...cat.values()].filter((e) => !deja.has(e.id) && (tout || coches.includes(e.id) || possible(e, profil)) && correspond(e, muscle, mots))
  const garder = () => {
    const lignes = coches.map((id) => nouvelleLigne(cat.get(id)!, profil))
    if (s) {
      changer(changerSeance(prog, s.id, (y) => ({ ...y, exercices: [...y.exercices, ...lignes] })))
      return remplacerPar(`${racine}/seance/${s.id}`)
    }
    const id = nouvelId()
    const q = { ...prog, seances: [...prog.seances, { id, nom: nom.trim().slice(0, 40) || `Séance ${prog.seances.length + 1}`, exercices: lignes }] }
    changer(jour === undefined ? q : poserSeance(q, id, jour, true, Date.now()))
    remplacerPar(`${racine}/seance/${id}`)
  }
  return (
    <Page titre={s ? 'Ajouter des exercices' : 'Créer une séance'} retour={s ? `${racine}/seance/${s.id}` : jour === undefined ? racine : `${racine}/jour/${jour}`} nomRetour={s?.nom}>
      {!s && <label>Nom de la séance<input value={nom} maxLength={40} autoComplete="off" enterKeyHint="done" onChange={(e) => setNom(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>}
      <Filtre {...{ cherche, setCherche, muscle, setMuscle }} />
      <ul className="exercices">
        {liste.map((e) => {
          const oui = coches.includes(e.id)
          return (
            <li key={e.id}>
              <button role="checkbox" aria-checked={oui} disabled={!oui && coches.length >= reste} onClick={() => setCoches(oui ? coches.filter((x) => x !== e.id) : [...coches, e.id])}>
                <b>{e.nom}</b><span className="note">{detail(e)}</span>
              </button>
              <Case oui={oui} />
            </li>
          )
        })}
      </ul>
      {liste.length === 0 && <p>Aucun exercice trouvé avec ces choix.</p>}
      <button className="secondaire" onClick={() => setCreer(true)}>Créer un exercice</button>
      {profil.lieu === 'maison' && <button className="secondaire" onClick={() => setTout(!tout)}>{tout ? 'Voir ma sélection' : 'Voir tous les exercices'}</button>}
      <div className="collant">
        <button className="principal" disabled={!coches.length} onClick={garder}>{!coches.length ? 'Coche tes exercices' : s ? `Ajouter (${coches.length})` : `Créer avec ${coches.length} exercice${coches.length > 1 ? 's' : ''}`}</button>
      </div>
    </Page>
  )
}

function Choisir(c: Contexte & { seance: Seance; ligne: Ligne }) {
  const { racine, prog, cat, profil, seance: s, ligne, changer, d, changerPerso } = c
  const ancien = cat.get(ligne.exercice)!
  const [muscle, setMuscle] = useState<Groupe>(null)
  const [cherche, setCherche] = useState('')
  const [tout, setTout] = useState(false)
  const [creer, setCreer] = useState(false)
  const prendre = (e: Exercice) => {
    // même genre d'exercice : on garde les réglages choisis
    const garde = ancien.unite === e.unite && ancien.gros === e.gros && !ancien.fixe && !e.fixe && ancien.charge === e.charge
    changer(changerLigne(prog, s.id, ligne.id, garde ? { exercice: e.id } : { ...nouvelleLigne(e, profil), id: ligne.id }), `${ancien.nom} remplacé par ${e.nom}.`)
    aller(`${racine}/seance/${s.id}`)
  }
  if (creer) return <Creer muscle={(muscle === 'cardio' ? null : muscle) ?? ancien.muscles[0]} annuler={() => setCreer(false)} valider={async (p) => {
    await changerPerso([...d.perso, p])
    prendre(catalogue([p]).get(p.id)!)
  }} />
  const mots = sansAccent(cherche.trim())
  const suggestions = !muscle && !mots && !tout
  const liste = (suggestions ? equivalents(ancien, cat, profil) : [...cat.values()].filter((e) => tout || possible(e, profil))).filter((e) => e.id !== ancien.id && correspond(e, muscle, mots))
  const deja = new Set(s.exercices.map((l) => l.exercice))
  liste.sort((x, y) => Number(deja.has(x.id)) - Number(deja.has(y.id)))
  return (
    <Page titre={`Remplacer ${ancien.nom}`} retour={`${racine}/ligne/${s.id}/${ligne.id}`} nomRetour={ancien.nom}>
      <Filtre {...{ cherche, setCherche, muscle, setMuscle }} />
      {suggestions && <h2>Exercices équivalents</h2>}
      <ul className="exercices">
        {liste.map((e) => <li key={e.id}><button onClick={() => prendre(e)}><b>{e.nom}</b><span className="note">{detail(e)}{deja.has(e.id) && ' · déjà dans la séance'}</span></button></li>)}
      </ul>
      {liste.length === 0 && <p>Aucun exercice trouvé avec ces choix.</p>}
      <button className="secondaire" onClick={() => setCreer(true)}>Créer un exercice</button>
      <button className="secondaire" onClick={() => setTout(!tout)}>{tout ? 'Voir ma sélection' : 'Voir tous les exercices'}</button>
    </Page>
  )
}

function Creer({ muscle, valider, annuler }: { muscle?: Muscle; valider: (p: Perso) => Promise<void>; annuler: () => void }) {
  const [p, setP] = useState<Omit<Perso, 'id'>>({ nom: '', muscle: muscle ?? 'pectoraux', materiel: 'salle', unite: 'rep' })
  const [erreur, setErreur] = useState('')
  return (
    <div className="contenu page">
      <button className="retour" onClick={annuler}><Fleche d="M15 5l-7 7 7 7" />Retour</button>
      <h1>Créer un exercice</h1>
      <form noValidate onSubmit={(e) => {
        e.preventDefault()
        if (!p.nom.trim()) return setErreur('Donne un nom à l’exercice.')
        valider({ ...p, nom: p.nom.trim(), id: `perso-${nouvelId()}` }).catch(() => setErreur('L’enregistrement n’a pas marché. Réessaie.'))
      }}>
        <label>Nom<input value={p.nom} maxLength={40} autoComplete="off" aria-invalid={!!erreur} aria-describedby="err-nom" onChange={(e) => { setErreur(''); setP({ ...p, nom: e.target.value }) }} /></label>
        <p id="err-nom" role="alert" className="erreur">{erreur}</p>
        <label>Muscle principal
          <select value={p.muscle} onChange={(e) => setP({ ...p, muscle: e.target.value as Muscle })}>{Object.entries(MUSCLES).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        </label>
        <label>Matériel
          <select value={p.materiel} onChange={(e) => setP({ ...p, materiel: e.target.value as Perso['materiel'] })}>
            <option value="salle">Machine de salle</option>
            <option value="corps">Sans matériel</option>
            {Object.entries(MATERIEL).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
          </select>
        </label>
        <label>On compte
          <select value={p.unite} onChange={(e) => setP({ ...p, unite: e.target.value as Perso['unite'] })}><option value="rep">Des répétitions</option><option value="s">Des secondes</option></select>
        </label>
        <button className="principal">Garder cet exercice</button>
      </form>
    </div>
  )
}

function ToutRegler({ racine, prog, cat, profil, changer }: Contexte) {
  const [r, setR] = useState(REGLAGES[profil.objectif])
  return (
    <Page titre="Régler séries et repos" retour={racine} nomRetour={prog.nom}>
      <p>Ces réglages s’appliquent à tous les exercices du programme. Les durées et les distances ne changent pas.</p>
      <section className="bloc"><h2>Gros exercices</h2>
      <p className="note">Squat, développé, rowing, soulevé de terre</p>
      <Reglages v={r.gros} changer={(x) => setR({ ...r, gros: { ...r.gros, ...x } })} /></section>
      <section className="bloc"><h2>Petits exercices</h2>
      <p className="note">Biceps, triceps, épaules, mollets, abdos</p>
      <Reglages v={r.petit} changer={(x) => setR({ ...r, petit: { ...r.petit, ...x } })} /></section>
      <button className="principal" onClick={() => { changer(toutRegler(prog, cat, r), 'Réglages appliqués.'); aller(racine) }}>Appliquer à tout le programme</button>
    </Page>
  )
}
